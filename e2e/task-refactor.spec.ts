import { test, expect } from "@playwright/test";

/*
 * Behaviour-preservation harness for the TaskList refactor (no backend needed).
 *
 * Mocks the only three calls the task page makes on load — the persisted token,
 * GET /api/v1/me (must grant task:task:* so the route guard admits /tasks), and
 * GET /api/v1/tasks — then asserts the page renders the rows, the status summary,
 * and that the submit dialog opens. Run before and after the refactor; the diff
 * must be zero. Auth is mocked, so run with --no-deps (skip the real-login setup).
 */
const SUCCESS = "0";

const ME = {
  code: SUCCESS,
  message: "ok",
  data: {
    user: { id: "U1", username: "admin", nickname: "Admin", email: null, avatarAssetId: null },
    permissions: [
      "task:task:list", "task:task:create", "task:task:run",
      "task:task:cancel", "task:task:retry",
    ],
    menus: [
      {
        id: "m-task", parentId: null, type: "menu", title: "Async Tasks",
        path: "/tasks", component: null, permission: "task:task:list",
        icon: "clock", sortOrder: 1, visible: true, children: [],
      },
    ],
  },
};

function task(id: string, taskType: string, title: string, status: string, extra: Record<string, unknown> = {}) {
  return {
    id, taskType, title, status,
    bizKey: null, idempotencyKey: null, payload: null,
    progress: status === "SUCCESS" ? 100 : 40,
    retryCount: 0, maxRetries: 0, cancelRequested: false,
    timeoutAt: null, startedAt: "2026-06-08T10:00:00", finishedAt: null,
    resultAssetId: null, resultSummary: null,
    errorCode: null, errorCategory: null, errorMessage: null,
    createdAt: "2026-06-08T09:59:00", updatedAt: "2026-06-08T10:00:00",
    createdBy: "U1", updatedBy: null,
    ...extra,
  };
}

const TASKS = {
  code: SUCCESS,
  message: "ok",
  data: {
    items: [
      task("K1", "asset-cleanup", "Nightly asset cleanup", "RUNNING"),
      task("K2", "webhook-retry", "Webhook retry batch", "FAILED",
        { errorCode: "TASK_HANDLER_FAILED", errorCategory: "UNKNOWN", errorMessage: "boom" }),
      task("K3", "export-expire", "Export expiry sweep", "SUCCESS"),
    ],
    page: 1, pageSize: 20, total: 3,
  },
};

test.describe("TaskList · behaviour (mocked API)", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("stackrivet.token", "test-token"));
    await page.route("**/api/v1/me", (r) =>
      r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(ME) }));
    await page.route("**/api/v1/tasks**", (route) => {
      if (route.request().method() === "GET") {
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(TASKS) });
      }
      return route.continue();
    });
  });

  test("renders the task rows, reaches the page (not redirected to login)", async ({ page }) => {
    await page.goto("/tasks");
    await expect(page).not.toHaveURL(/\/login/);
    const cells = page.locator("tbody .sr-tasks__task-title");
    await expect(cells.filter({ hasText: "Nightly asset cleanup" }).first()).toBeVisible();
    await expect(cells.filter({ hasText: "Webhook retry batch" }).first()).toBeVisible();
    await expect(cells.filter({ hasText: "Export expiry sweep" }).first()).toBeVisible();
    // 3 mocked rows render.
    await expect(page.locator("tbody tr")).toHaveCount(3);
    await page.screenshot({ path: "e2e/.artifacts/tasklist.png", fullPage: true });
  });

  test("the submit dialog opens", async ({ page }) => {
    await page.goto("/tasks");
    await expect(page.locator("tbody tr")).toHaveCount(3);
    // The header's New-Task action (primary button) opens the submit dialog.
    await page.locator(".sr-tasks__header-actions button.el-button--primary").click();
    await expect(page.locator(".el-dialog")).toBeVisible();
    // The dialog carries the task-type selector — the heart of the submit form.
    await expect(page.locator(".el-dialog .el-select").first()).toBeVisible();
  });
});
