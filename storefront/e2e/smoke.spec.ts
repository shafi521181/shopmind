import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const KEY_ROUTES = [
  "/",
  "/shop",
  "/shop?sort=newest",
  "/shop?sort=best_selling",
  "/categories",
  "/brands",
  "/deals",
  "/journal",
  "/help",
  "/contact",
  "/corporate",
  "/about",
  "/cart",
  "/orders/track",
  "/login",
  "/ai",
  "/wishlist",
  "/policies/shipping",
  "/policies/privacy",
];

test.describe("storefront smoke", () => {
  test("primary nav sort links resolve to listing sorts", async ({ page }, testInfo) => {
    await page.goto("/");
    if (testInfo.project.name === "mobile") {
      await page.getByRole("button", { name: /open menu|menu/i }).click();
    }
    await page.getByRole("link", { name: "New Arrivals" }).first().click();
    await expect(page).toHaveURL(/sort=newest/);

    await page.goto("/");
    if (testInfo.project.name === "mobile") {
      await page.getByRole("button", { name: /open menu|menu/i }).click();
    }
    await page.getByRole("link", { name: "Best Sellers" }).first().click();
    await expect(page).toHaveURL(/sort=best_selling/);
  });

  test("footer critical links are reachable", async ({ page }) => {
    await page.goto("/");
    for (const name of ["Help center", "Track order", "Corporate / bulk", "Privacy"]) {
      const link = page.locator("footer").getByRole("link", { name });
      await expect(link).toBeVisible();
      const href = await link.getAttribute("href");
      expect(href).toBeTruthy();
      const res = await page.request.get(href!);
      expect(res.status(), href!).toBeLessThan(400);
    }
  });

  test("cart empty state and login form validation surfaces", async ({ page }) => {
    await page.goto("/cart");
    await expect(page.getByText(/empty|no items|bag is empty/i).first()).toBeVisible();

    await page.goto("/login");
    await page.getByRole("button", { name: /sign in|log in/i }).click();
    await expect(page.locator("[aria-invalid='true'], [role='alert']").first()).toBeVisible();
  });

  test("skip link targets main content", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: /skip to content/i });
    await expect(skip).toBeFocused();
    await skip.press("Enter");
    await expect(page.locator("#main-content")).toBeVisible();
  });
});

test.describe("responsive viewports", () => {
  for (const width of [390, 768, 1280, 1440] as const) {
    test(`home renders at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      await expect(page.getByRole("banner").or(page.locator("header")).first()).toBeVisible();
      await expect(page.locator("#main-content")).toBeVisible();
    });
  }
});

test.describe("accessibility smoke (axe)", () => {
  for (const route of KEY_ROUTES.slice(0, 8)) {
    test(`axe serious+ on ${route}`, async ({ page }) => {
      await page.goto(route);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      const serious = results.violations.filter(
        (v) => v.impact === "serious" || v.impact === "critical",
      );
      expect(
        serious,
        serious.map((v) => `${v.id}: ${v.help}`).join("\n"),
      ).toEqual([]);
    });
  }
});
