import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const WIDTHS = [360, 390, 768, 1024, 1280, 1440] as const;
const ROUTES = ["/", "/about", "/journal", "/help", "/shop"] as const;

test.describe("design parity screenshots", () => {
  for (const width of WIDTHS) {
    for (const route of ROUTES) {
      test(`${route} @ ${width}px — no horizontal overflow`, async ({ page }, testInfo) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(route, { waitUntil: "domcontentloaded" });
        await expect(page.locator("#main-content")).toBeVisible();

        const overflow = await page.evaluate(() => {
          const doc = document.documentElement;
          return doc.scrollWidth > doc.clientWidth + 1;
        });
        expect(overflow, `horizontal overflow at ${width}px on ${route}`).toBe(false);

        const shotDir = path.join(testInfo.project.outputDir, "parity");
        fs.mkdirSync(shotDir, { recursive: true });
        const file = path.join(
          shotDir,
          `${route.replace(/\W+/g, "_") || "home"}_${width}.png`,
        );
        await page.screenshot({ path: file, fullPage: false });
        expect(fs.existsSync(file)).toBe(true);
      });
    }
  }

  test("homepage includes Stitch section landmarks in Design fallback", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    // Design fallback uses HomePageView section ids / headings
    await expect(page.getByRole("heading", { level: 2 }).first()).toBeVisible();
    const main = page.locator("#main-content");
    await expect(main).toBeVisible();
  });
});
