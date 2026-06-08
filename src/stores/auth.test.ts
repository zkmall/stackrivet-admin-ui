import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { useAuthStore, TOKEN_STORAGE_KEY } from "./auth";
import { loginRequest, fetchMe } from "@/api/auth";
import type { LoginResponse, MeResponse } from "@/types/auth";

vi.mock("@/api/auth", () => ({
  loginRequest: vi.fn(),
  logoutRequest: vi.fn().mockResolvedValue(undefined),
  fetchMe: vi.fn(),
}));

const user = {
  id: "U000000001",
  username: "admin",
  nickname: "Administrator",
  email: "admin@example.com",
  avatarAssetId: null,
};

const loginResponse: LoginResponse = {
  accessToken: "test-token",
  tokenType: "Bearer",
  expiresIn: 3600,
  user,
  permissions: ["task:task:list", "asset:asset:list"],
  menus: [],
};

describe("auth store", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(loginRequest).mockReset();
    vi.mocked(fetchMe).mockReset();
    setActivePinia(createPinia());
  });

  it("persists only the token and keeps permissions in memory after login", async () => {
    vi.mocked(loginRequest).mockResolvedValue(loginResponse);
    const auth = useAuthStore();

    await auth.login("admin", "stackrivet2026");

    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe("test-token");
    expect(auth.hasPermission("task:task:list")).toBe(true);
    expect(auth.hasPermission("system:user:list")).toBe(false);
    expect(auth.user?.username).toBe("admin");
  });

  it("clears stale local state when bootstrap /me fails", async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, "stale-token");
    vi.mocked(fetchMe).mockRejectedValue(new Error("401"));
    const auth = useAuthStore();

    await auth.bootstrap();

    expect(auth.isAuthenticated).toBe(false);
    expect(auth.ready).toBe(true);
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull();
  });

  it("rebuilds user, menu and permissions from /me during bootstrap", async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, "valid-token");
    const me: MeResponse = {
      user,
      permissions: ["system:user:list"],
      menus: [
        {
          id: "M1",
          parentId: null,
          type: "menu",
          title: "Users",
          path: "/system/users",
          component: "UsersView",
          permission: "system:user:list",
          icon: "users",
          sortOrder: 1,
          visible: true,
          children: [],
        },
      ],
    };
    vi.mocked(fetchMe).mockResolvedValue(me);
    const auth = useAuthStore();

    await auth.bootstrap();

    expect(auth.hasPermission("system:user:list")).toBe(true);
    expect(auth.menus).toHaveLength(1);
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe("valid-token");
  });
});
