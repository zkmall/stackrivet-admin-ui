import { apiClient, type PageResponse } from "./client";

/** Mirrors UserResponse from stackrivet-system (includes the user's roleIds). */
export interface UserVo {
  id: string;
  username: string;
  nickname: string | null;
  email: string | null;
  mobile: string | null;
  avatarAssetId: string | null;
  deptId: string | null;
  status: string;
  /** Role grants currently in sr_sys_user_role for this user. */
  roleIds: string[];
  lastLoginAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface UserListQuery {
  keyword?: string;
  deptId?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

/**
 * Partial-update payload. Every field optional; only set keys are mutated server-side.
 * For `roleIds`:
 *   - omit / undefined ⇒ leave grants untouched
 *   - `[]` ⇒ clear all grants
 *   - non-empty list ⇒ atomic replace inside the same @Transactional boundary
 */
export interface UserUpdatePayload {
  nickname?: string;
  email?: string;
  mobile?: string;
  deptId?: string;
  status?: "active" | "disabled" | "locked";
  roleIds?: string[];
}

/** Create payload — username + password required (create-only); deptId optional. */
export interface UserCreatePayload {
  username: string;
  password: string;
  nickname: string;
  email?: string;
  mobile?: string;
  deptId?: string;
  status?: "active" | "disabled" | "locked";
  roleIds?: string[];
}

export function listUsers(query: UserListQuery = {}): Promise<PageResponse<UserVo>> {
  return apiClient.get<unknown, PageResponse<UserVo>>("/users", { params: query });
}

export function getUser(id: string): Promise<UserVo> {
  return apiClient.get<unknown, UserVo>(`/users/${id}`);
}

export function updateUser(id: string, payload: UserUpdatePayload): Promise<UserVo> {
  return apiClient.put<unknown, UserVo>(`/users/${id}`, payload);
}

export function createUser(payload: UserCreatePayload): Promise<UserVo> {
  return apiClient.post<unknown, UserVo>("/users", payload);
}
