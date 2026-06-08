import { test as setup, expect } from "@playwright/test";

/*
 * Logs in once through the real login form and saves the authenticated
 * storage state (the JWT the auth store persists to localStorage) so the
 * smoke/asset specs reuse the session instead of logging in each time.
 */
const AUTH_FILE = "e2e/.auth/admin.json";
const USERNAME = process.env.E2E_ADMIN_USER ?? "admin";
const PASSWORD = process.env.E2E_ADMIN_PASS ?? "stackrivet2026";

setup("authenticate as the bootstrap admin", async ({ page }) => {
  await page.goto("/login");

  // Element Plus inputs render native <input>; username placeholder is a literal,
  // the password field is the only type=password on the page.
  await page.locator('input[placeholder="admin"]').fill(USERNAME);
  await page.locator('input[type="password"]').fill(PASSWORD);
  await page.locator("button.el-button--primary").click();

  // The route guard redirects away from /login once the token lands.
  await page.waitForURL((url) => !url.pathname.endsWith("/login"), { timeout: 15_000 });
  await expect(page).not.toHaveURL(/\/login$/);

  await page.context().storageState({ path: AUTH_FILE });
});
