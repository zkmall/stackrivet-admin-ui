import { apiClient, type PageResponse } from "./client";

export type TaskStatus =
  | "PENDING"
  | "RUNNING"
  | "SUCCESS"
  | "FAILED"
  | "RETRYING"
  | "CANCELLED"
  | "TIMEOUT";

export type TaskErrorCategory =
  | "VALIDATION"
  | "PERMISSION"
  | "IO"
  | "REMOTE"
  | "TIMEOUT"
  | "UNKNOWN";

/** Mirrors com.stackrivet.task.instance.vo.TaskInstanceResponse. */
export interface TaskInstanceVo {
  id: string;
  taskType: string;
  title: string;
  bizKey: string | null;
  idempotencyKey: string | null;
  payload: string | null;
  status: TaskStatus;
  progress: number | null;
  retryCount: number | null;
  maxRetries: number | null;
  cancelRequested: boolean | null;
  timeoutAt: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  resultAssetId: string | null;
  resultSummary: string | null;
  errorCode: string | null;
  errorCategory: TaskErrorCategory | null;
  errorMessage: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  createdBy: string | null;
  updatedBy: string | null;
}

export interface TaskListQuery {
  keyword?: string;
  taskType?: string;
  status?: TaskStatus | "";
  bizKey?: string;
  page?: number;
  pageSize?: number;
}

export interface TaskSubmitRequest {
  taskType: string;
  title?: string;
  bizKey?: string;
  idempotencyKey?: string;
  payload?: string;
  maxRetries?: number;
  timeoutSeconds?: number;
}

export interface TaskRetryRequest {
  reason?: string;
  timeoutSeconds?: number;
}

export function listTasks(query: TaskListQuery = {}): Promise<PageResponse<TaskInstanceVo>> {
  return apiClient.get<unknown, PageResponse<TaskInstanceVo>>("/tasks", { params: query });
}

export function getTask(id: string): Promise<TaskInstanceVo> {
  return apiClient.get<unknown, TaskInstanceVo>(`/tasks/${id}`);
}

export function submitTask(payload: TaskSubmitRequest): Promise<TaskInstanceVo> {
  return apiClient.post<unknown, TaskInstanceVo>("/tasks", payload);
}

export function runTask(id: string): Promise<TaskInstanceVo> {
  return apiClient.post<unknown, TaskInstanceVo>(`/tasks/${id}/run`);
}

export function cancelTask(id: string): Promise<TaskInstanceVo> {
  return apiClient.post<unknown, TaskInstanceVo>(`/tasks/${id}/cancel`);
}

export function retryTask(id: string, payload: TaskRetryRequest = {}): Promise<TaskInstanceVo> {
  return apiClient.post<unknown, TaskInstanceVo>(`/tasks/${id}/retry`, payload);
}
