import { apiClient } from "./client";
import type { LoginResponse, MeResponse } from "@/types/auth";

/**
 * POST /api/v1/auth/login
 */
export function loginRequest(username: string, password: string): Promise<LoginResponse> {
  return apiClient.post<unknown, LoginResponse>("/auth/login", { username, password });
}

/**
 * POST /api/v1/auth/logout
 * The server revokes the token's jti until it expires; the client also discards it.
 */
export function logoutRequest(): Promise<void> {
  return apiClient.post<unknown, void>("/auth/logout");
}

/**
 * GET /api/v1/me
 */
export function fetchMe(): Promise<MeResponse> {
  return apiClient.get<unknown, MeResponse>("/me");
}
