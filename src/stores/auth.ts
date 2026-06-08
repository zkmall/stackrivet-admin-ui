import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { loginRequest, logoutRequest, fetchMe } from "@/api/auth";
import type { UserInfo, MenuNode } from "@/types/auth";

/**
 * Auth store · single source of truth for the bearer token, user profile,
 * permission set and dynamic menu tree.
 *
 * Persistence: only the token is written to localStorage (under
 * {@link TOKEN_STORAGE_KEY}). User / permissions / menus are re-fetched on app
 * boot via {@link bootstrap}; we avoid persisting them so a stale localStorage
 * after a privilege change cannot grant the user phantom menus.
 */

const TOKEN_STORAGE_KEY = "stackrivet.token";

export const useAuthStore = defineStore("auth", () => {
  const token = ref<string | null>(localStorage.getItem(TOKEN_STORAGE_KEY));
  const user = ref<UserInfo | null>(null);
  const permissions = ref<Set<string>>(new Set());
  const menus = ref<MenuNode[]>([]);
  const ready = ref(false);

  const isAuthenticated = computed(() => token.value !== null);

  function setToken(newToken: string | null) {
    token.value = newToken;
    if (newToken) {
      localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  }

  function applyMeOrLogin(res: { user: UserInfo; permissions: string[]; menus: MenuNode[] }) {
    user.value = res.user;
    permissions.value = new Set(res.permissions);
    menus.value = res.menus;
  }

  function clear() {
    setToken(null);
    user.value = null;
    permissions.value = new Set();
    menus.value = [];
  }

  async function login(username: string, password: string): Promise<void> {
    const res = await loginRequest(username, password);
    setToken(res.accessToken);
    applyMeOrLogin(res);
    ready.value = true;
  }

  async function logout(): Promise<void> {
    try {
      await logoutRequest();
    } catch {
      // swallow — local state must clear even if the server is unreachable
    }
    clear();
  }

  async function bootstrap(): Promise<void> {
    if (!token.value) {
      ready.value = true;
      return;
    }
    try {
      const me = await fetchMe();
      applyMeOrLogin(me);
    } catch {
      clear();
    } finally {
      ready.value = true;
    }
  }

  function hasPermission(code: string): boolean {
    return permissions.value.has(code);
  }

  return {
    token,
    user,
    permissions,
    menus,
    ready,
    isAuthenticated,
    login,
    logout,
    bootstrap,
    hasPermission,
    clear,
  };
});

export { TOKEN_STORAGE_KEY };
