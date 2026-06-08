import { apiClient, type PageResponse } from "./client";

/** Mirrors com.stackrivet.system.menu.vo.MenuResponse. */
export interface MenuVo {
  id: string;
  parentId: string | null;
  type: "dir" | "menu" | "button" | "api";
  title: string;
  path: string | null;
  component: string | null;
  permission: string | null;
  icon: string | null;
  sortOrder: number;
  visible: boolean;
  status: "active" | "disabled";
  createdAt: string | null;
  updatedAt: string | null;
}

/** Mirrors com.stackrivet.system.menu.vo.MenuTreeNode (recursive). */
export interface MenuTreeNodeVo extends MenuVo {
  children: MenuTreeNodeVo[];
}

export interface MenuListQuery {
  keyword?: string;
  type?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}

export interface MenuCreatePayload {
  parentId?: string | null;
  type: "dir" | "menu" | "button" | "api";
  title: string;
  path?: string | null;
  component?: string | null;
  permission?: string | null;
  icon?: string | null;
  sortOrder?: number;
  visible?: boolean;
  status?: "active" | "disabled";
}

/**
 * PATCH-style merge: every field optional. `parentId === ""` moves the row to
 * root. `parentId === null` or `undefined` leaves the current parent alone.
 */
export interface MenuUpdatePayload {
  parentId?: string | null;
  type?: "dir" | "menu" | "button" | "api";
  title?: string;
  path?: string | null;
  component?: string | null;
  permission?: string | null;
  icon?: string | null;
  sortOrder?: number;
  visible?: boolean;
  status?: "active" | "disabled";
}

export function listMenus(query: MenuListQuery = {}): Promise<PageResponse<MenuVo>> {
  return apiClient.get<unknown, PageResponse<MenuVo>>("/menus", { params: query });
}

export function getMenuTree(): Promise<MenuTreeNodeVo[]> {
  return apiClient.get<unknown, MenuTreeNodeVo[]>("/menus/tree");
}

export function getMenu(id: string): Promise<MenuVo> {
  return apiClient.get<unknown, MenuVo>(`/menus/${id}`);
}

export function createMenu(payload: MenuCreatePayload): Promise<MenuVo> {
  return apiClient.post<unknown, MenuVo>("/menus", payload);
}

export function updateMenu(id: string, payload: MenuUpdatePayload): Promise<MenuVo> {
  return apiClient.put<unknown, MenuVo>(`/menus/${id}`, payload);
}

export function deleteMenu(id: string): Promise<void> {
  return apiClient.delete<unknown, void>(`/menus/${id}`);
}
