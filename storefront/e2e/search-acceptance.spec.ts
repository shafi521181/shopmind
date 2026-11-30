import { expect, test, type Page } from "@playwright/test";

const WIDTHS = [320, 375, 390, 430, 768, 1024, 1440] as const;

function intersects(
  a: { x: number; y: number; width: number; height: number } | null,
  b: { x: number; y: number; width: number; height: number } | null,
) {
  if (!a || !b) return false;
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

async function geometry(page: Page) {
  const clear = page.locator("#main-content").getByRole("button", { name: "Clear Search", exact: true });
  const pill = page.getByRole("button", { name: /item\(s\)/ });
  await expect(clear).toBeVisible();
  await expect(pill).toBeVisible();
  await clear.scrollIntoViewIfNeeded();
  const clearBox = await clear.boundingBox();
  const pillBox = await pill.boundingBox();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  );
  return {
    overlap: intersects(clearBox, pillBox),
    overflow,
    clear: clearBox,
    pill: pillBox,
  };
}

test.describe("search acceptance", () => {
  test("header suggestions, results, product, and cart round trip", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    const failed: string[] = [];
    page.on("response", (response) => {
      const url = response.url();
      if (response.status() >= 500 && /\/api\/|\/search|\/products/.test(url)) {
        failed.push(`${response.status()} ${url}`);
      }
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const injected = await page.locator("[data-cursor-ref]").count();
    expect(injected).toBe(0);
    await page.waitForFunction(() => {
      const input = document.querySelector('input[role="combobox"]');
      return !!input && Object.keys(input).some((key) => key.startsWith("__reactProps"));
    });

    const search = page.getByRole("combobox", { name: "Search products" });
    await search.click();
    await search.fill("sare");
    const listbox = page.getByRole("listbox", { name: "Search suggestions" });
    const suggestions = listbox.getByRole("group", { name: "Suggestions", exact: true });
    const products = listbox.getByRole("group", { name: "Products", exact: true });
    const querySuggestion = suggestions.getByRole("option", { name: "saree", exact: true });
    const productSuggestion = products.getByRole("option", { name: /Pistachio Printed and Appliqued Cotton Saree/ });
    await expect(querySuggestion).toBeVisible();
    await expect(productSuggestion).toBeVisible();
    await search.press("ArrowDown");
    await search.press("Enter");
    await expect(page).toHaveURL(/\/search\?q=saree/);
    const content = page.locator("#main-content");
    await expect(content.getByRole("link", { name: "Pistachio Printed and Appliqued Cotton Saree", exact: true })).toBeVisible();

    await page.goto("/search?q=" + encodeURIComponent("শাড়ি"));
    await expect(page.locator("#main-content").getByRole("link", { name: "Pistachio Printed and Appliqued Cotton Saree", exact: true })).toBeVisible();

    await page.goto("/products/pistachio-printed-and-appliqued-cotton-saree");
    await expect(page.getByRole("heading", { name: "Pistachio Printed and Appliqued Cotton Saree" }).first()).toBeVisible();
    await page.waitForFunction(() => {
      const button = [...document.querySelectorAll("button")].find((node) =>
        (node.textContent ?? "").includes("Add to Bag"),
      );
      return !!button && Object.keys(button).some((key) => key.startsWith("__reactProps"));
    });
    const purchase = page.locator("#main-content");
    const green = purchase.getByRole("listbox", { name: "Product variants" }).getByRole("option", { name: "Green", exact: true });
    await green.click();
    const added = page.waitForResponse(
      (response) => response.url().includes("/cart/items") && response.request().method() === "POST",
    );
    await purchase.getByRole("button", { name: /^Add to Bag —/ }).click();
    expect((await added).status()).toBeLessThan(400);
    await page.goto("/cart");
    const bag = page.locator("#main-content");
    await expect(bag.getByText("Pistachio Printed and Appliqued Cotton Saree", { exact: true })).toBeVisible();
    const removed = page.waitForResponse(
      (response) => /\/cart\/items\/\d+/.test(response.url()) && response.request().method() === "DELETE",
    );
    await bag.getByRole("button", { name: "Remove", exact: true }).click();
    expect((await removed).status()).toBeLessThan(400);
    await expect(bag.getByText("Your shopping bag is empty.", { exact: true })).toBeVisible();

    expect(failed, failed.join("\n")).toEqual([]);
    const appErrors = errors.filter((line) => !/favicon|Download the React DevTools/i.test(line));
    expect(appErrors, appErrors.join("\n")).toEqual([]);
  });

  for (const width of WIDTHS) {
    test(`clear search and bag pill do not overlap at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: width < 768 ? 812 : 900 });
      await page.goto("/search?q=saree");
      const atRest = await geometry(page);
      expect(atRest.overflow, JSON.stringify(atRest)).toBe(false);
      expect(atRest.overlap, JSON.stringify(atRest)).toBe(false);
    });
  }

  test("mobile overlay accepts Bangla and closes with Escape", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    await page.getByRole("button", { name: "Open search" }).click();
    const dialog = page.getByRole("dialog", { name: "Search" });
    await expect(dialog).toBeVisible();
    const field = dialog.getByRole("combobox", { name: "Search products" });
    await expect(field).toBeFocused();
    await field.fill("শাড়ি");
    await expect(dialog.getByRole("listbox", { name: "Search suggestions" }).getByRole("option", { name: /Pistachio Printed and Appliqued Cotton Saree/ })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("button", { name: "Open search" })).toBeFocused();
  });
});
