import { defineConfig, devices } from "@playwright/test";

/**
 * STAGING-LARAGON-1 — commerce Playwright config.
 * Hard-fails if API origin targets shared development (:8001) or is unset incorrectly.
 */
const STOREFRONT_PORT = Number(process.env.PLAYWRIGHT_COMMERCE_PORT ?? 3011);
const baseURL =
  process.env.PLAYWRIGHT_BASE_URL ?? `http://127.0.0.1:${STOREFRONT_PORT}`;
const apiOrigin = (
  process.env.PLAYWRIGHT_API_ORIGIN ?? "http://127.0.0.1:8011"
).replace(/\/$/, "");

if (/:(8001|8000)\b/.test(apiOrigin) || /shopmind ai/i.test(apiOrigin)) {
  throw new Error(
    `playwright.commerce.config refused shared API origin: ${apiOrigin}. Use http://127.0.0.1:8011 only.`,
  );
}
if (!/:(8011)\b/.test(apiOrigin) && process.env.PLAYWRIGHT_ALLOW_NON_8011 !== "1") {
  throw new Error(
    `playwright.commerce.config requires API :8011 (got ${apiOrigin}).`,
  );
}

process.env.PLAYWRIGHT_API_ORIGIN = apiOrigin;
process.env.PLAYWRIGHT_EXPECT_ISOLATED =
  process.env.PLAYWRIGHT_EXPECT_ISOLATED ?? "1";

export default defineConfig({
  testDir: "./e2e",
  // Smoke only until :8011 isolation is verified (STAGING-LARAGON-2).
  // Guard-against-shared lives in default Playwright config; this config never targets :8001.
  testMatch: ["**/browser-commerce-smoke.spec.ts"],
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report-commerce" }]],
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "off",
    navigationTimeout: 45_000,
    extraHTTPHeaders: {
      "X-ShopMind-Commerce-Test": "1",
    },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
