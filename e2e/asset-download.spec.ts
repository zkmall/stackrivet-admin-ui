import { test, expect } from "@playwright/test";

/*
 * Closes fix-asset-access-control 6.5: a literal admin-ui click-download.
 * Uploads a small asset, then clicks the row's download button — which does
 * window.open(signedUrl) — and proves the browser opens the signed, no-bearer
 * local-stream URL and it serves the bytes (HTTP 200, non-empty).
 */
test.describe("asset download (closes fix-asset-access-control 6.5)", () => {
  test("upload an asset then click-download it in the browser", async ({ page, context }) => {
    const fileName = `e2e-probe-${Date.now()}.txt`;
    const fileBody = `stackrivet e2e asset ${fileName}`;

    await page.goto("/assets");
    await expect(page.locator(".el-table")).toBeVisible();

    // Upload via the hidden native file input (the "Upload" button just clicks it).
    await page.locator("input.sr-assets__file-input").setInputFiles({
      name: fileName,
      mimeType: "text/plain",
      buffer: Buffer.from(fileBody),
    });

    // The new asset appears as a table row keyed by its original filename.
    const row = page.locator(".el-table__row", { hasText: fileName }).first();
    await expect(row).toBeVisible({ timeout: 15_000 });

    // Click the row's download button → the app does window.open(signedUrl).
    const [popup] = await Promise.all([
      context.waitForEvent("page"),
      row.locator(".el-button--primary").first().click(),
    ]);

    await popup.waitForLoadState("domcontentloaded").catch(() => {});
    const signedUrl = popup.url();
    expect(signedUrl).toContain("/api/v1/assets/local-stream/");
    expect(signedUrl).toContain("sig=");

    // The signed URL really serves the bytes — HTTP 200, non-empty body.
    const res = await page.request.get(signedUrl);
    expect(res.status()).toBe(200);
    expect((await res.body()).byteLength).toBeGreaterThan(0);

    await popup.close();
  });
});
