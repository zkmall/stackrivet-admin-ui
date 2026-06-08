import { apiClient, type PageResponse } from "./client";

/** Mirrors com.stackrivet.system.dict.vo.DictTypeResponse. */
export interface DictTypeVo {
  id: string;
  code: string;
  name: string;
  status: string;
  remark: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

/** Mirrors com.stackrivet.system.dict.vo.DictItemResponse. */
export interface DictItemVo {
  id: string;
  dictTypeId: string;
  label: string;
  value: string;
  color: string | null;
  sortOrder: number;
  status: string;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface DictTypeListQuery {
  keyword?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface DictItemListQuery {
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface DictTypeCreatePayload {
  code: string;
  name: string;
  status?: string;
  remark?: string | null;
}

export interface DictTypeUpdatePayload {
  name?: string;
  status?: string;
  remark?: string | null;
}

export interface DictItemCreatePayload {
  label: string;
  value: string;
  color?: string | null;
  sortOrder?: number;
  status?: string;
}

export interface DictItemUpdatePayload {
  label?: string;
  color?: string | null;
  sortOrder?: number;
  status?: string;
}

// ---------------------------------------------------------------- types

export function listDictTypes(query: DictTypeListQuery = {}): Promise<PageResponse<DictTypeVo>> {
  return apiClient.get<unknown, PageResponse<DictTypeVo>>("/dictionaries", { params: query });
}

export function getDictType(id: string): Promise<DictTypeVo> {
  return apiClient.get<unknown, DictTypeVo>(`/dictionaries/${id}`);
}

export function createDictType(payload: DictTypeCreatePayload): Promise<DictTypeVo> {
  return apiClient.post<unknown, DictTypeVo>("/dictionaries", payload);
}

export function updateDictType(id: string, payload: DictTypeUpdatePayload): Promise<DictTypeVo> {
  return apiClient.put<unknown, DictTypeVo>(`/dictionaries/${id}`, payload);
}

export function deleteDictType(id: string): Promise<void> {
  return apiClient.delete<unknown, void>(`/dictionaries/${id}`);
}

// ---------------------------------------------------------------- items

export function listDictItems(
  typeId: string,
  query: DictItemListQuery = {}
): Promise<PageResponse<DictItemVo>> {
  return apiClient.get<unknown, PageResponse<DictItemVo>>(`/dictionaries/${typeId}/items`, {
    params: query,
  });
}

export function createDictItem(typeId: string, payload: DictItemCreatePayload): Promise<DictItemVo> {
  return apiClient.post<unknown, DictItemVo>(`/dictionaries/${typeId}/items`, payload);
}

export function updateDictItem(id: string, payload: DictItemUpdatePayload): Promise<DictItemVo> {
  return apiClient.put<unknown, DictItemVo>(`/dictionaries/items/${id}`, payload);
}

export function deleteDictItem(id: string): Promise<void> {
  return apiClient.delete<unknown, void>(`/dictionaries/items/${id}`);
}
