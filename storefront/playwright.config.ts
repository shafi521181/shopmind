import { defineConfig, devices } from "@playwright/test";

/**
 * Checkpoint I: tests MUST target a production `next start` server.
 * Default port 3011 avoids colliding with a developer `next dev` on :3000.
 * Set PLAYWRIGHT_REUSE=1 only when intentionally attaching to an existing server.
 */
const PORT = Number(process.env.PLAYWRIGHT_PORT ?? 3011);
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://127.0.0.1:${PORT}`;
const reuse = process.env.PLAYWRIGHT_REUSE === "1";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // Measured: unbounded workers + shared next:dev caused timeout storms in Checkpoint H.
  workers: process.env.CI ? 1 : 2,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  timeout: 45_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "off",
    navigationTimeout: 30_000,
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    {
      name: "mobile",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: reuse
    ? undefined
    : {
        command: `npx next start --port ${PORT}`,
        url: baseURL,
        reuseExistingServer: false,
        timeout: 120_000,
      },
});
