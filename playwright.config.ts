import { defineConfig, devices } from "@playwright/test";

/*
 * StackRivet admin-ui end-to-end tests.
 *
 * Requires a running StackRivet backend (default http://127.0.0.1:8080 with the
 * bootstrap admin/stackrivet2026 seed) — Playwright auto-starts the Vite dev server,
 * which proxies /api to E2E_API_PROXY. See e2e/README.md.
 */
const DEV_PORT = Number(process.env.E2E_DEV_PORT ?? 5173);
const BASE_URL = process.env.E2E_BASE_URL ?? `http://127.0.0.1:${DEV_PORT}`;
const API_PROXY = process.env.E2E_API_PROXY ?? "http://127.0.0.1:8080";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  timeout: 30_000,
  expect: { timeout: 10_000 },

  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },

  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], storageState: "e2e/.auth/admin.json" },
      dependencies: ["setup"],
    },
    // CI runs the full matrix; locally `--project=chromium` is enough.
    {
      name: "firefox",
      use: { ...devices["Desktop Firefox"], storageState: "e2e/.auth/admin.json" },
      dependencies: ["setup"],
    },
    {
      name: "webkit",
      use: { ...devices["Desktop Safari"], storageState: "e2e/.auth/admin.json" },
      dependencies: ["setup"],
    },
  ],

  webServer: {
    command: `pnpm dev`,
    env: { VITE_DEV_PORT: String(DEV_PORT), VITE_API_PROXY: API_PROXY },
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
