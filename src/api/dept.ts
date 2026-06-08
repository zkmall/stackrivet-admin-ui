import { apiClient } from "./client";

/** Mirrors com.stackrivet.system.dept.vo.DeptResponse. */
export interface DeptVo {
  id: string;
  parentId: string | null;
  name: string;
  code: string | null;
  sortOrder: number;
  status: string;
  createdAt: string | null;
  updatedAt: string | null;
}

/** Recursive tree node returned by GET /departments/tree. */
export interface DeptTreeNode {
  id: string;
  parentId: string | null;
  name: string;
  code: string | null;
  sortOrder: number;
  status: string;
  createdAt: string | null;
  children: DeptTreeNode[];
}

export interface DeptCreatePayload {
  parentId?: string | null;
  name: string;
  code?: string | null;
  sortOrder?: number;
  status?: string;
}

export interface DeptUpdatePayload {
  parentId?: string | null;
  name?: string;
  code?: string | null;
  sortOrder?: number;
  status?: string;
}

export function getDeptTree(): Promise<DeptTreeNode[]> {
  return apiClient.get<unknown, DeptTreeNode[]>("/departments/tree");
}

export function getDept(id: string): Promise<DeptVo> {
  return apiClient.get<unknown, DeptVo>(`/departments/${id}`);
}

export function createDept(payload: DeptCreatePayload): Promise<DeptVo> {
  return apiClient.post<unknown, DeptVo>("/departments", payload);
}

export function updateDept(id: string, payload: DeptUpdatePayload): Promise<DeptVo> {
  return apiClient.put<unknown, DeptVo>(`/departments/${id}`, payload);
}

export function deleteDept(id: string): Promise<void> {
  return apiClient.delete<unknown, void>(`/departments/${id}`);
}
