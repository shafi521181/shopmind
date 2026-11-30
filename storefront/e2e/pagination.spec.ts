import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Global hybrid pagination acceptance.
 * Runs against the catalog fixture set (12 products) that production builds use while
 * NEXT_PUBLIC_USE_CATALOG_FIXTURES=true; `pageSize` forces multi-page states.
 */

// `:visible` skips React's hidden streaming copy that briefly coexists with the revealed boundary.
const PRODUCT_NAV = 'nav[aria-label="Product pages"]:visible';
const SEARCH_NAV = 'nav[aria-label="Search result pages"]:visible';

async function listingHrefs(page: Page): Promise<string[]> {
  return page
    .getByTestId("product-listing")
    .locator('a[href^="/products/"]')
    .evaluateAll((links) => [...new Set(links.map((a) => a.getAttribute("href") ?? ""))]);
}

function status(page: Page) {
  return page.locator(PRODUCT_NAV).locator("xpath=..").locator("p").first();
}

test.describe("hybrid pagination — /shop", () => {
  test("hidden when the total fits on one page", async ({ page }) => {
    await page.goto("/shop");
    await expect(page.getByText("12 Items Curated")).toBeVisible();
    expect(await listingHrefs(page)).toHaveLength(12);
    await expect(page.locator(PRODUCT_NAV)).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Load Next/ })).toHaveCount(0);
  });

  test("numbers replace items, Load More appends, history restores", async ({ page }) => {
    await page.goto("/shop?pageSize=5");
    const nav = page.locator(PRODUCT_NAV);
    await expect(status(page)).toHaveText("Showing 5 of 12 curated pieces");
    await expect(nav.locator('[aria-current="page"]')).toHaveText("1");
    await expect(page.getByTestId("pagination-progress-fill")).toHaveAttribute("style", /41\.66/);
    const first = await listingHrefs(page);
    expect(first).toHaveLength(5);

    await nav.getByRole("link", { name: "Page 2" }).click();
    await expect(page).toHaveURL(/[?&]page=2(&|$)/);
    await expect(nav.locator('[aria-current="page"]')).toHaveText("2");
    const second = await listingHrefs(page);
    expect(second).toHaveLength(5);
    expect(second.filter((href) => first.includes(href))).toEqual([]);

    await page.getByRole("button", { name: "Load Next 2 Pieces" }).click();
    await expect(status(page)).toHaveText("Showing 7 of 12 curated pieces");
    await expect(page).toHaveURL(/[?&]page=2(&|$)/);
    await expect(page.getByRole("button", { name: /Load Next/ })).toHaveCount(0);
    const appended = await listingHrefs(page);
    expect(appended).toHaveLength(7);
    expect(appended.slice(0, 5)).toEqual(second);

    await page.goBack();
    await expect(page).not.toHaveURL(/[?&]page=/);
    await expect(nav.locator('[aria-current="page"]')).toHaveText("1");
    expect(await listingHrefs(page)).toEqual(first);
  });

  test("Previous/Next respect the ends", async ({ page }) => {
    await page.goto("/shop?pageSize=5&page=3");
    const nav = page.locator(PRODUCT_NAV);
    await expect(nav.locator('[aria-current="page"]')).toHaveText("3");
    await expect(nav.getByRole("link", { name: "Next page" })).toHaveCount(0);
    await expect(nav.locator('[aria-disabled="true"]')).toContainText("Next");

    await nav.getByRole("link", { name: "Previous page" }).click();
    await expect(nav.locator('[aria-current="page"]')).toHaveText("2");
    await nav.getByRole("link", { name: "Previous page" }).click();
    await expect(nav.locator('[aria-current="page"]')).toHaveText("1");
    await expect(nav.getByRole("link", { name: "Previous page" })).toHaveCount(0);
  });

  test("keyboard Enter on a page link navigates", async ({ page }) => {
    await page.goto("/shop?pageSize=5");
    const link = page.locator(PRODUCT_NAV).getByRole("link", { name: "Page 3" });
    await link.focus();
    await expect(link).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/[?&]page=3(&|$)/);
    await expect(page.locator(PRODUCT_NAV).locator('[aria-current="page"]')).toHaveText("3");
  });

  test("sort change resets to page 1 and keeps other params", async ({ page }) => {
    await page.goto("/shop?pageSize=5&page=2");
    await page.waitForLoadState("networkidle");
    await page.getByRole("combobox", { name: "Sort catalog" }).selectOption("price_asc");
    await expect(page).toHaveURL(/sort=price_asc/);
    await expect(page).toHaveURL(/pageSize=5/);
    await expect(page).not.toHaveURL(/[?&]page=/);
    await expect(page.locator(PRODUCT_NAV).locator('[aria-current="page"]')).toHaveText("1");
  });

  test("pagination controls have no serious axe violations", async ({ page }) => {
    await page.goto("/shop?pageSize=1&page=6");
    await expect(page.locator(PRODUCT_NAV)).toBeVisible();
    const results = await new AxeBuilder({ page })
      .include('nav[aria-label="Product pages"]')
      .include('[role="progressbar"]')
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious, serious.map((v) => `${v.id}: ${v.help}`).join("\n")).toEqual([]);
  });

  test("deep link renders the requested page server-side", async ({ page }) => {
    await page.goto("/shop?pageSize=1&page=6");
    const nav = page.locator(PRODUCT_NAV);
    await expect(nav.locator('[aria-current="page"]')).toHaveText("6");
    await expect(nav.locator("li")).toHaveText(["Previous", "1", "…", "5", "6", "7", "…", "12", "Next"]);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe("hybrid pagination — other listings", () => {
  test("generic category uses its own total", async ({ page }) => {
    await page.goto("/categories/home-living?pageSize=2");
    await expect(status(page)).toHaveText("Showing 2 of 3 curated pieces");
    await page.getByRole("button", { name: "Load Next 1 Piece" }).click();
    await expect(status(page)).toHaveText("Showing 3 of 3 curated pieces");
    expect(await listingHrefs(page)).toHaveLength(3);
    await expect(page.getByRole("button", { name: /Load Next/ })).toHaveCount(0);
  });

  test("search query change resets pagination", async ({ page }) => {
    await page.goto("/search?pageSize=5&page=2");
    const nav = page.locator(SEARCH_NAV);
    await expect(nav.locator('[aria-current="page"]')).toHaveText("2");
    await expect(page.getByRole("button", { name: "Load Next 2 Matches" })).toBeVisible();

    // The hero field is a controlled input: typing before hydration never reaches React state.
    await page.waitForLoadState("networkidle");
    const input = page.getByRole("main").getByRole("searchbox", { name: "Search products" });
    await input.fill("silk");
    await page.getByRole("button", { name: /AI Search/ }).click();
    await expect(page).toHaveURL(/q=silk/);
    await expect(page).not.toHaveURL(/[?&]page=/);
    await expect(page.getByText(/Showing 1–2 of 2 results/).first()).toBeVisible();
    await expect(nav).toHaveCount(0);
  });

  test("deals and electronics hide pagination at their scoped totals", async ({ page }) => {
    await page.goto("/deals?pageSize=1");
    await expect(page.getByText("Commute Headphones").first()).toBeVisible();
    await expect(page.locator('nav[aria-label="Deal pages"]')).toHaveCount(0);

    await page.goto("/categories/audio-tech?pageSize=3");
    await expect(status(page)).toHaveText("Showing 3 of 4 curated pieces");
  });
});
