import { expect, test } from "@playwright/test";
import { assertCommerceIsolation } from "./helpers/assertCommerceIsolation";

/**
 * STAGING-LARAGON-1 / STAGING-LARAGON-2 — non-financial smoke AFTER isolation proven.
 * Skips entirely when isolation is not available (fail-closed, no shared mutations).
 */
const apiOrigin = (
  process.env.PLAYWRIGHT_API_ORIGIN ?? "http://127.0.0.1:8011"
).replace(/\/$/, "");

test.describe("BROWSER-COMMERCE isolated smoke", () => {
  test.beforeAll(async ({ request }) => {
    if (/:(8001|8000)\b/.test(apiOrigin)) {
      throw new Error(`Refusing shared API ${apiOrigin}`);
    }
    try {
      await assertCommerceIsolation(request, { apiOrigin });
    } catch (err) {
      test.skip(
        true,
        `Isolation not proven for ${apiOrigin}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  });

  test("shop page loads without fixture leakage markers", async ({ page }) => {
    test.setTimeout(90_000);
    const res = await page.goto("/shop", { waitUntil: "domcontentloaded" });
    expect(res?.status() ?? 0).toBeLessThan(400);
    await expect(page.locator("#main-content")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/fixtureProducts|USE_CATALOG_FIXTURES/i)).toHaveCount(0);
  });
});
