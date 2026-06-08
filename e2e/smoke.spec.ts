import { test, expect } from "@playwright/test";

test.describe("auth guard", () => {
  // Run these without the saved admin session.
  test.use({ storageState: { cookies: [], origins: [] } });

  test("unauthenticated visit to a protected route redirects to /login", async ({ page }) => {
    await page.goto("/system/users");
    // The guard appends a ?from= return path, so match /login without the end anchor.
    await expect(page).toHaveURL(/\/login(\?|$)/);
    await expect(page.locator('input[placeholder="admin"]')).toBeVisible();
  });
});

test.describe("authenticated admin", () => {
  test("dashboard renders after login", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/dashboard$/);
    // The custom sidebar proves the authenticated app shell mounted.
    await expect(page.locator(".admin-shell__sidebar")).toBeVisible();
  });

  test("users list loads real rows from the API", async ({ page }) => {
    await page.goto("/system/users");
    await expect(page).toHaveURL(/\/system\/users$/);
    await expect(page.locator(".el-table")).toBeVisible();
    // The bootstrap admin is always present → at least one row from the backend.
    await expect(page.locator(".el-table__row").first()).toBeVisible({ timeout: 15_000 });
  });
});
