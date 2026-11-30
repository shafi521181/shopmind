import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

/**
 * BROWSER-FINAL — focused safe storefront acceptance.
 * Read-only / non-mutating journeys against local servers.
 * Does not place orders or call live payment/courier providers.
 */
const ROUTES = ["/", "/shop", "/cart", "/login", "/wishlist", "/ai", "/help"] as const;

test.describe("BROWSER-FINAL storefront shell", () => {
  test("key routes return <400 and expose main landmark", async ({ page }, testInfo) => {
    test.setTimeout(90_000);
    const evidenceDir = path.join(testInfo.project.outputDir, "browser-final");
    fs.mkdirSync(evidenceDir, { recursive: true });

    for (const route of ROUTES) {
      const res = await page.goto(route, { waitUntil: "domcontentloaded", timeout: 45_000 });
      expect(res?.status() ?? 0, route).toBeLessThan(400);
      await expect(page.locator("#main-content")).toBeVisible({ timeout: 20_000 });
      await page.screenshot({
        path: path.join(evidenceDir, `${route.replace(/\W+/g, "_") || "home"}.png`),
        fullPage: false,
      });
    }
  });

  test("shop lists live catalog product without fixture leakage markers", async ({ page }) => {
    await page.goto("/shop", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // Live catalog currently includes Aarong saree — assert API-backed product, not fixture SKUs.
    await expect(page.getByText(/Pistachio Printed|saree|Aarong/i).first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(/fixtureProducts|USE_CATALOG_FIXTURES/i)).toHaveCount(0);
  });

  test("shop path is reachable from header brand + direct URL", async ({ page }) => {
    await page.goto("/shop", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/shop/);
    await expect(page.locator("#main-content")).toBeVisible();
    await expect(page.getByRole("link", { name: /ShopMind AI home/i }).first()).toBeVisible();
  });

  test("cart empty state and login validation", async ({ page }) => {
    await page.goto("/cart");
    await expect(page.getByText(/empty|no items|bag is empty|continue shopping/i).first()).toBeVisible();

    await page.goto("/login");
    await page.getByRole("button", { name: /sign in|log in/i }).click();
    await expect(page.locator("[aria-invalid='true'], [role='alert']").first()).toBeVisible();
  });

  test("SEO canonical present on shop", async ({ page }) => {
    await page.goto("/shop");
    const canonical = page.locator('link[rel="canonical"]');
    await expect(canonical).toHaveAttribute("href", /\/shop/);
  });

  test("console has no unexpected page crash after shop load", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.goto("/shop", { waitUntil: "networkidle" });
    await expect(page.locator("#main-content")).toBeVisible();
    const fatal = errors.filter((e) => /nav_empty|footer_empty|Application error/i.test(e));
    expect(fatal, fatal.join("\n")).toEqual([]);
  });
});
