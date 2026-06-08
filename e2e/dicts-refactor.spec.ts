import { test, expect } from "@playwright/test";

/*
 * Behaviour-preservation harness for the DictsView refactor (no backend).
 * Mocks the token + GET /api/v1/me (system:dict:* so the guard admits the page)
 * + GET /api/v1/dictionaries, then asserts the type table renders and the
 * create-type dialog opens. Green before and after the refactor. --no-deps.
 */
const SUCCESS = "0";

const ME = {
  code: SUCCESS,
  message: "ok",
  data: {
    user: { id: "U1", username: "admin", nickname: "Admin", email: null, avatarAssetId: null },
    permissions: [
      "system:dict:list", "system:dict:create",
      "system:dict:update", "system:dict:delete",
    ],
    menus: [
      {
        id: "m-dict", parentId: null, type: "menu", title: "Dictionaries",
        path: "/system/dicts", component: null, permission: "system:dict:list",
        icon: "book", sortOrder: 1, visible: true, children: [],
      },
    ],
  },
};

function dictType(id: string, code: string, name: string, status = "active") {
  return {
    id, code, name, status,
    remark: `remark for ${code}`,
    createdAt: "2026-06-08T09:00:00", updatedAt: "2026-06-08T09:00:00",
  };
}

const TYPES = {
  code: SUCCESS,
  message: "ok",
  data: {
    items: [
      dictType("D1", "user_status", "User status"),
      dictType("D2", "order_state", "Order state", "disabled"),
    ],
    page: 1, pageSize: 20, total: 2,
  },
};

test.describe("DictsView · behaviour (mocked API)", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("stackrivet.token", "test-token"));
    await page.route("**/api/v1/me", (r) =>
      r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(ME) }));
    await page.route("**/api/v1/dictionaries**", (route) => {
      if (route.request().method() === "GET") {
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(TYPES) });
      }
      return route.continue();
    });
  });

  test("renders the dict-type rows", async ({ page }) => {
    await page.goto("/system/dicts");
    await expect(page).not.toHaveURL(/\/login/);
    await expect(page.locator(".sr-dicts__table tbody tr")).toHaveCount(2);
    await expect(page.locator(".sr-dicts__table")).toContainText("user_status");
    await expect(page.locator(".sr-dicts__table")).toContainText("Order state");
    await page.screenshot({ path: "e2e/.artifacts/dictsview.png", fullPage: true });
  });

  test("the create-type dialog opens", async ({ page }) => {
    await page.goto("/system/dicts");
    await expect(page.locator(".sr-dicts__table tbody tr")).toHaveCount(2);
    await page.locator(".sr-dicts__header button.el-button--primary").click();
    await expect(page.locator(".el-dialog")).toBeVisible();
  });
});
