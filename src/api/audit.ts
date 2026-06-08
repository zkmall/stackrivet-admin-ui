import { apiClient, type PageResponse } from "./client";

// ============================================================ operation log

/** Mirrors com.stackrivet.audit.vo.OperationLogResponse. */
export interface OperationLogVo {
  id: string;
  traceId: string | null;
  userId: string | null;
  username: string | null;
  ip: string | null;
  userAgent: string | null;
  method: string;
  path: string;
  operation: string | null;
  operationType: string | null;
  requestSummary: string | null;
  responseSummary: string | null;
  success: boolean;
  errorMessage: string | null;
  durationMs: number;
  createdAt: string | null;
}

export interface OperationLogQuery {
  keyword?: string;
  userId?: string;
  operationType?: string;
  success?: boolean;
  startTime?: string;
  endTime?: string;
  page?: number;
  pageSize?: number;
}

export function listOperationLogs(query: OperationLogQuery = {}): Promise<PageResponse<OperationLogVo>> {
  return apiClient.get<unknown, PageResponse<OperationLogVo>>("/audit/operations", { params: query });
}

// ============================================================ login log

/** Mirrors com.stackrivet.audit.vo.LoginLogResponse. */
export interface LoginLogVo {
  id: string;
  traceId: string | null;
  username: string;
  userId: string | null;
  ip: string | null;
  userAgent: string | null;
  success: boolean;
  failureReason: string | null;
  createdAt: string | null;
}

export interface LoginLogQuery {
  username?: string;
  success?: boolean;
  startTime?: string;
  endTime?: string;
  page?: number;
  pageSize?: number;
}

export function listLoginLogs(query: LoginLogQuery = {}): Promise<PageResponse<LoginLogVo>> {
  return apiClient.get<unknown, PageResponse<LoginLogVo>>("/audit/logins", { params: query });
}

// ============================================================ exception log

/** Mirrors com.stackrivet.audit.vo.ExceptionLogResponse. */
export interface ExceptionLogVo {
  id: string;
  traceId: string | null;
  exceptionType: string;
  message: string | null;
  stackDigest: string | null;
  path: string | null;
  userId: string | null;
  createdAt: string | null;
}

export interface ExceptionLogQuery {
  traceId?: string;
  exceptionType?: string;
  path?: string;
  startTime?: string;
  endTime?: string;
  page?: number;
  pageSize?: number;
}

export function listExceptionLogs(query: ExceptionLogQuery = {}): Promise<PageResponse<ExceptionLogVo>> {
  return apiClient.get<unknown, PageResponse<ExceptionLogVo>>("/audit/exceptions", { params: query });
}
