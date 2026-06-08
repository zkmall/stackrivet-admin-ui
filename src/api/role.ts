import { apiClient, type PageResponse } from "./client";

/** Mirrors com.stackrivet.system.role.vo.RoleResponse. */
export interface RoleVo {
  id: string;
  code: string;
  name: string;
  dataScope: "all" | "dept_tree" | "dept" | "self";
  status: "active" | "disabled";
  menuIds: string[];
  createdAt: string | null;
  updatedAt: string | null;
}

export interface RoleListQuery {
  keyword?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface RoleCreatePayload {
  code: string;
  name: string;
  dataScope?: "all" | "dept_tree" | "dept" | "self";
  status?: "active" | "disabled";
  menuIds?: string[];
}

/**
 * For `menuIds`:
 *   - omit / `null` ⇒ leave grants untouched
 *   - `[]` ⇒ clear all grants for this role
 *   - non-empty list ⇒ atomic replace
 * Code is immutable post-create (server ignores attempts to mutate it).
 */
export interface RoleUpdatePayload {
  name?: string;
  dataScope?: "all" | "dept_tree" | "dept" | "self";
  status?: "active" | "disabled";
  menuIds?: string[] | null;
}

export function listRoles(query: RoleListQuery = {}): Promise<PageResponse<RoleVo>> {
  return apiClient.get<unknown, PageResponse<RoleVo>>("/roles", { params: query });
}

export function getRole(id: string): Promise<RoleVo> {
  return apiClient.get<unknown, RoleVo>(`/roles/${id}`);
}

export function createRole(payload: RoleCreatePayload): Promise<RoleVo> {
  return apiClient.post<unknown, RoleVo>("/roles", payload);
}

export function updateRole(id: string, payload: RoleUpdatePayload): Promise<RoleVo> {
  return apiClient.put<unknown, RoleVo>(`/roles/${id}`, payload);
}

export function deleteRole(id: string): Promise<void> {
  return apiClient.delete<unknown, void>(`/roles/${id}`);
}
