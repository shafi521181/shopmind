import { defineConfig } from "@playwright/test";

/**
 * AI-2C.3 clean-browser run. Uses the installed Edge channel so no
 * Playwright browser binary is downloaded. Attach to the running storefront.
 */
export default defineConfig({
  testDir: "./e2e",
  testMatch: "search-acceptance.spec.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [["list"]],
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000",
    channel: "msedge",
    headless: true,
    launchOptions: { timeout: 20_000 },
    trace: "off",
    screenshot: "only-on-failure",
    video: "off",
  },
});
