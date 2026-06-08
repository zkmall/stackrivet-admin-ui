import { apiClient, type PageResponse } from "./client";

/** Mirrors com.stackrivet.system.param.vo.SysParamResponse. */
export interface SysParamVo {
  id: string;
  key: string;
  /** Redacted to "********" by the server when encrypted=true. */
  value: string;
  valueType: "string" | "number" | "boolean" | "json";
  scope: "system" | "tenant";
  encrypted: boolean;
  remark: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface ParamListQuery {
  keyword?: string;
  valueType?: string;
  scope?: string;
  page?: number;
  pageSize?: number;
}

export interface ParamCreatePayload {
  key: string;
  value: string;
  valueType?: string;
  scope?: string;
  encrypted?: boolean;
  remark?: string | null;
}

export interface ParamUpdatePayload {
  value?: string;
  valueType?: string;
  scope?: string;
  encrypted?: boolean;
  remark?: string | null;
}

export function listParams(query: ParamListQuery = {}): Promise<PageResponse<SysParamVo>> {
  return apiClient.get<unknown, PageResponse<SysParamVo>>("/params", { params: query });
}

export function getParam(id: string): Promise<SysParamVo> {
  return apiClient.get<unknown, SysParamVo>(`/params/${id}`);
}

export function createParam(payload: ParamCreatePayload): Promise<SysParamVo> {
  return apiClient.post<unknown, SysParamVo>("/params", payload);
}

export function updateParam(id: string, payload: ParamUpdatePayload): Promise<SysParamVo> {
  return apiClient.put<unknown, SysParamVo>(`/params/${id}`, payload);
}

export function deleteParam(id: string): Promise<void> {
  return apiClient.delete<unknown, void>(`/params/${id}`);
}
