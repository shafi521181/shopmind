import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

/** Approved 18-page architecture × required viewports = 108 combinations. */
const WIDTHS = [360, 390, 768, 1024, 1280, 1440] as const;

const ROUTES = [
  { path: "/", name: "home" },
  { path: "/shop", name: "shop" },
  { path: "/categories/electronics", name: "category" },
  { path: "/products/sony-wh-1000xm5", name: "pdp" },
  { path: "/cart", name: "cart" },
  { path: "/checkout", name: "checkout" },
  { path: "/orders/confirmation", name: "order-confirmation" },
  { path: "/orders/track", name: "order-track" },
  { path: "/ai", name: "ai" },
  { path: "/search", name: "search" },
  { path: "/compare", name: "compare" },
  { path: "/wishlist", name: "wishlist" },
  { path: "/deals", name: "deals" },
  { path: "/journal", name: "journal" },
  { path: "/about", name: "about" },
  { path: "/help", name: "help" },
  { path: "/contact", name: "contact" },
  { path: "/corporate", name: "corporate" },
] as const;

test.describe("responsive 18×6 matrix", () => {
  for (const width of WIDTHS) {
    for (const route of ROUTES) {
      test(`${route.name} @ ${width}px`, async ({ page }, testInfo) => {
        await page.setViewportSize({ width, height: 900 });
        const res = await page.goto(route.path, { waitUntil: "domcontentloaded" });
        expect(res?.ok() ?? false, `HTTP ${res?.status()} for ${route.path}`).toBe(true);

        const main = page.locator("#main-content");
        await expect(main).toBeVisible();

        const overflow = await page.evaluate(() => {
          const doc = document.documentElement;
          return {
            overflow: doc.scrollWidth > doc.clientWidth + 1,
            scrollWidth: doc.scrollWidth,
            clientWidth: doc.clientWidth,
          };
        });
        expect(
          overflow.overflow,
          `horizontal overflow at ${width}px on ${route.path} (scroll=${overflow.scrollWidth}, client=${overflow.clientWidth})`,
        ).toBe(false);

        const shotDir = path.join(testInfo.project.outputDir, "responsive-matrix");
        fs.mkdirSync(shotDir, { recursive: true });
        const file = path.join(shotDir, `${route.name}_${width}.png`);
        await page.screenshot({ path: file, fullPage: false });
        expect(fs.existsSync(file)).toBe(true);
      });
    }
  }
});
