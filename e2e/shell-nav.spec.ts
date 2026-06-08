import { test, expect } from "@playwright/test";

/*
 * Verifies the typed route registry drives the AdminLayout shell (no backend):
 * the sidebar nav and the breadcrumb both derive from APP_ROUTES. Mocks the
 * token + /api/v1/me (broad perms + server menus so nav items pass canShow) and
 * the two landing-page list calls. --no-deps (auth mocked).
 */
const SUCCESS = "0";

const NAV_PATHS = [
  "/dashboard", "/generator", "/assets", "/tasks",
  "/system/users", "/system/roles", "/system/depts", "/system/posts",
  "/system/menus", "/system/dicts", "/system/params",
  "/audit/operations", "/audit/logins", "/audit/exceptions",
];

function menu(path: string, i: number) {
  return {
    id: `m${i}`, parentId: null, type: "menu", title: path,
    path, component: null, permission: null, icon: null,
    sortOrder: i, visible: true, children: [],
  };
}

const ME = {
  code: SUCCESS,
  message: "ok",
  data: {
    user: { id: "U1", username: "admin", nickname: "Admin", email: null, avatarAssetId: null },
    permissions: [
      "generator:table:list", "asset:asset:list", "task:task:list",
      "system:user:list", "system:role:list", "system:dept:list", "system:post:list",
      "system:menu:list", "system:dict:list", "system:param:list",
      "audit:operation:list", "audit:login:list", "audit:exception:list",
    ],
    menus: NAV_PATHS.map(menu),
  },
};

const EMPTY_PAGE = { code: SUCCESS, message: "ok", data: { items: [], page: 1, pageSize: 20, total: 0 } };

test.describe("AdminLayout · registry-driven shell (mocked API)", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("stackrivet.token", "test-token"));
    await page.route("**/api/v1/me", (r) =>
      r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(ME) }));
    await page.route("**/api/v1/tasks**", (r) =>
      r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(EMPTY_PAGE) }));
    await page.route("**/api/v1/dictionaries**", (r) =>
      r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(EMPTY_PAGE) }));
  });

  test("main rail: sidebar nav renders from the registry + breadcrumb localizes", async ({ page }) => {
    await page.goto("/tasks");
    await expect(page).not.toHaveURL(/\/login/);
    // Wait for the shell to hydrate (bootstrap() async-loads menus -> permittedPaths -> nav).
    await expect(page.locator(".nav__item").first()).toBeVisible();
    // Registry-derived nav rendered (dashboard + build group + dev examples), not empty.
    expect(await page.locator(".nav__item").count()).toBeGreaterThanOrEqual(4);
    // Breadcrumb current page comes from the registry titleKey -> i18n (resolved, not a raw key).
    const current = (await page.locator(".topbar-current").innerText()).trim();
    expect(current.length).toBeGreaterThan(0);
    expect(current).not.toMatch(/^nav\./);
  });

  test("settings rail: nav + breadcrumb derive from the registry for a different route", async ({ page }) => {
    await page.goto("/system/dicts");
    await expect(page).not.toHaveURL(/\/login/);
    await expect(page.locator(".nav__item").first()).toBeVisible();
    expect(await page.locator(".nav__item").count()).toBeGreaterThanOrEqual(4);
    const current = (await page.locator(".topbar-current").innerText()).trim();
    expect(current.length).toBeGreaterThan(0);
    expect(current).not.toMatch(/^nav\./);

    // The breadcrumb title is per-route (registry name -> titleKey), so /system/dicts
    // must not show the /tasks title.
    await page.route("**/api/v1/tasks**", (r) =>
      r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(EMPTY_PAGE) }));
    await page.goto("/tasks");
    const tasksTitle = (await page.locator(".topbar-current").innerText()).trim();
    expect(tasksTitle).not.toBe(current);
  });
});
