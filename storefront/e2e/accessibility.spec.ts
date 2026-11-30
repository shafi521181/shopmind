import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const AXE_ROUTES = [
  "/",
  "/shop",
  "/categories/electronics",
  "/products/sony-wh-1000xm5",
  "/cart",
  "/checkout",
  "/account",
  "/about",
  "/journal",
  "/help",
  "/contact",
  "/corporate",
  "/login",
] as const;

test.describe("accessibility axe (storefront)", () => {
  for (const route of AXE_ROUTES) {
    test(`serious+critical on ${route}`, async ({ page }) => {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await expect(page.locator("#main-content")).toBeVisible();

      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();

      const serious = results.violations.filter(
        (v) => v.impact === "serious" || v.impact === "critical",
      );

      expect(
        serious,
        serious
          .map(
            (v) =>
              `${v.id} (${v.impact}): ${v.help} — ${v.nodes
                .slice(0, 3)
                .map((n) => n.target.join(">"))
                .join("; ")}`,
          )
          .join("\n"),
      ).toEqual([]);
    });
  }
});
