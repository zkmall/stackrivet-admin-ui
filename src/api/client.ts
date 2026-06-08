import axios, { type AxiosInstance } from "axios";

/**
 * StackRivet API response wrapper · mirrors com.stackrivet.common.web.R<T>.
 * See api-design.md §2.2.
 */
export interface ApiResponse<T> {
  code: string;
  message: string;
  data: T;
  traceId?: string;
}

export interface PageResponse<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
}

export const SUCCESS_CODE = "0";

/**
 * Token storage key — kept in sync with stores/auth.ts so the request
 * interceptor stays decoupled from the Pinia store (which may not yet be
 * initialised during early axios calls).
 */
const TOKEN_STORAGE_KEY = "stackrivet.token";

function appPath(path: string): string {
  const base = import.meta.env.VITE_BASE_PATH ?? "/";
  const normalizedBase = base.endsWith("/") ? base : `${base}/`;
  const normalizedPath = path.replace(/^\/+/, "");
  return normalizedBase === "/" ? `/${normalizedPath}` : `${normalizedBase}${normalizedPath}`;
}

export interface StackRivetError extends Error {
  code?: string;
  traceId?: string;
  status?: number;
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: "/api/v1",
  timeout: 30_000,
  headers: { "Content-Type": "application/json" },
});

// --- Request interceptor ---------------------------------------------------
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// --- Response interceptor --------------------------------------------------
apiClient.interceptors.response.use(
  (res) => {
    const body = res.data as ApiResponse<unknown>;
    if (body && typeof body === "object" && "code" in body) {
      if (body.code !== SUCCESS_CODE) {
        const err: StackRivetError = Object.assign(new Error(body.message ?? "Request failed"), {
          code: body.code,
          traceId: body.traceId,
          status: res.status,
        });
        return Promise.reject(err);
      }
      return body.data;
    }
    return res.data;
  },
  (err) => {
    const status = err.response?.status;
    const body = err.response?.data as ApiResponse<unknown> | undefined;
    const wrapped: StackRivetError = Object.assign(
      new Error(body?.message ?? err.message ?? "Network error"),
      {
        code: body?.code ?? (status ? `HTTP_${status}` : "NETWORK_ERROR"),
        traceId: body?.traceId,
        status,
      }
    );

    if (status === 401) {
      // Clear token + redirect via the auth helper (lazy import to avoid circular dep).
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      const loginPath = appPath("login");
      const onLoginPage = window.location.pathname === loginPath;
      if (!onLoginPage) {
        // Defer to avoid intercepting the very response that triggered the redirect.
        setTimeout(() => {
          window.location.assign(
            `${loginPath}?from=` + encodeURIComponent(window.location.pathname + window.location.search)
          );
        }, 0);
      }
    }

    return Promise.reject(wrapped);
  }
);
