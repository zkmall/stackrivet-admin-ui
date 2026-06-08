/**
 * Mirrors the auth DTOs from stackrivet-security/.../auth/dto.
 * Keep these in sync with the OpenAPI spec at /v3/api-docs.
 */

export interface UserInfo {
  id: string;
  username: string;
  nickname: string | null;
  email: string | null;
  avatarAssetId: string | null;
}

export interface MenuNode {
  id: string;
  parentId: string | null;
  type: string; // dir / menu / button / api
  title: string;
  path: string | null;
  component: string | null;
  permission: string | null;
  icon: string | null;
  sortOrder: number;
  visible: boolean;
  children: MenuNode[];
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string; // always "Bearer"
  expiresIn: number; // seconds
  user: UserInfo;
  permissions: string[];
  menus: MenuNode[];
}

export interface MeResponse {
  user: UserInfo;
  permissions: string[];
  menus: MenuNode[];
}
