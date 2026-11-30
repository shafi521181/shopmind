/**
 * In-process clean-browser run for AI-2C.3.
 * Uses the installed Edge channel. Does not download a Playwright browser.
 * The Playwright test runner busy-waited on this machine after a prior browser
 * launch; this script uses the same library through chromium.launch(), which
 * returns a browser here.
 */
import { chromium } from "@playwright/test";

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000";
const widths = [320, 375, 390, 430, 768, 1024, 1440];

function intersects(a, b) {
  if (!a || !b) return false;
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function boxOf(rect) {
  if (!rect || rect.width === 0 || rect.height === 0) return null;
  return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
}

async function measure(page) {
  return page.evaluate(() => {
    const clear = document.querySelector('button[aria-label="Clear Search"]');
    const pill = [...document.querySelectorAll("button")].find((node) =>
      /item\(s\)/.test(node.getAttribute("aria-label") ?? ""),
    );
    const rect = (node) => {
      if (!node) return null;
      const r = node.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    };
    return {
      clear: rect(clear),
      pill: rect(pill),
      viewport: { width: window.innerWidth, height: window.innerHeight },
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      cursorRefs: document.querySelectorAll("[data-cursor-ref]").length,
    };
  });
}

const report = {
  browser: null,
  journey: { ok: false, steps: [], errors: [], failedRequests: [] },
  geometry: [],
  overlay: { ok: false, detail: "" },
};

const browser = await chromium.launch({ channel: "msedge", headless: true, timeout: 20_000 });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.setDefaultTimeout(20_000);
  const errors = [];
  const failed = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("response", (response) => {
    const url = response.url();
    if (response.status() >= 500 && /\/api\/|\/search|\/products/.test(url)) {
      failed.push(`${response.status()} ${url}`);
    }
  });

  if (process.env.SEARCH_ACCEPTANCE_FROM !== "overlay") {
  await page.goto(baseURL + "/", { waitUntil: "domcontentloaded" });
  const injected = await page.locator("[data-cursor-ref]").count();
  report.journey.steps.push(`cursor-ref ${injected}`);
  if (injected !== 0) throw new Error(`IDE attributes present: ${injected}`);
  await page.waitForFunction(() => {
    const input = document.querySelector('input[role="combobox"]');
    return !!input && Object.keys(input).some((key) => key.startsWith("__reactProps"));
  });

  const search = page.getByRole("combobox", { name: "Search products" });
  await search.click();
  await search.fill("sare");
  const saree = page.getByRole("option", { name: "saree", exact: true }).first();
  await saree.waitFor({ state: "visible" });
  await page.getByRole("option", { name: /Pistachio Printed/ }).first().waitFor({ state: "visible" });
  report.journey.steps.push("suggestions visible");
  await search.press("ArrowDown");
  await search.press("Enter");
  await page.waitForURL(/\/search\?q=saree/);
  await page.getByRole("link", { name: "Pistachio Printed and Appliqued Cotton Saree" }).first().waitFor();
  report.journey.steps.push("english results");

  await page.goto(baseURL + "/search?q=" + encodeURIComponent("শাড়ি"), { waitUntil: "domcontentloaded" });
  await page.getByRole("link", { name: "Pistachio Printed and Appliqued Cotton Saree" }).first().waitFor();
  report.journey.steps.push("bangla results");

  await page.goto(baseURL + "/products/pistachio-printed-and-appliqued-cotton-saree", {
    waitUntil: "domcontentloaded",
  });
  await page.getByRole("heading", { name: "Pistachio Printed and Appliqued Cotton Saree" }).first().waitFor();
  await page.waitForFunction(() => {
    const button = [...document.querySelectorAll("button")].find((node) =>
      (node.textContent ?? "").includes("Add to Bag"),
    );
    return !!button && Object.keys(button).some((key) => key.startsWith("__reactProps"));
  });
  const green = page.getByRole("option", { name: "Green" });
  if (await green.count()) {
    await green.first().click();
    report.journey.steps.push("green selected");
  }
  const added = page.waitForResponse(
    (response) => response.url().includes("/cart/items") && response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Add to Bag" }).first().click();
  const addResponse = await added;
  report.journey.steps.push(`add ${addResponse.status()}`);
  await page.goto(baseURL + "/cart", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Shopping Bag" }).waitFor();
  await page.getByText("Pistachio Printed and Appliqued Cotton Saree").first().waitFor();
  report.journey.steps.push("cart shows product");
  const removed = page.waitForResponse(
    (response) => /\/cart\/items\/\d+/.test(response.url()) && response.request().method() === "DELETE",
  );
  await page.getByRole("button", { name: /Remove/ }).first().click();
  const removeResponse = await removed;
  report.journey.steps.push(`remove ${removeResponse.status()}`);
  await page.getByText("Your shopping bag is empty.").first().waitFor();
  report.journey.steps.push("cart empty");

  const ua = await page.evaluate(() => navigator.userAgent);
  report.browser = { ua, headless: true, baseURL };
  report.journey.errors = errors.filter((line) => !/favicon|Download the React DevTools/i.test(line));
  report.journey.failedRequests = failed;
  report.journey.ok = report.journey.errors.length === 0 && failed.length === 0;

  for (const width of widths) {
    const height = width < 768 ? 812 : 900;
    try {
      await page.setViewportSize({ width, height });
      await page.goto(baseURL + "/search?q=saree", { waitUntil: "domcontentloaded" });
      await page.locator('button[aria-label="Clear Search"]').first().waitFor();
      const atRest = await measure(page);
      const clear = page.locator('button[aria-label="Clear Search"]').first();
      await clear.scrollIntoViewIfNeeded();
      const scrolled = await measure(page);
      const restOverlap = intersects(boxOf(atRest.clear), boxOf(atRest.pill));
      const scrolledOverlap = intersects(boxOf(scrolled.clear), boxOf(scrolled.pill));
      report.geometry.push({
        width,
        height,
        atRest,
        scrolled,
        restOverlap,
        scrolledOverlap,
        ok:
          !atRest.overflow &&
          !scrolled.overflow &&
          !restOverlap &&
          !scrolledOverlap &&
          Boolean(atRest.clear) &&
          Boolean(atRest.pill),
      });
    } catch (error) {
      report.geometry.push({
        width,
        height,
        ok: false,
        error: error instanceof Error ? error.message.split("\n")[0] : String(error),
      });
    }
  }
  }

  try {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(baseURL + "/", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => {
      const button = [...document.querySelectorAll("button")].find((node) => node.getAttribute("aria-label") === "Open search");
      return !!button && Object.keys(button).some((key) => key.startsWith("__reactProps"));
    });
    report.journey.steps.push("overlay ready");
    await page.getByRole("button", { name: "Open search" }).click();
    const dialog = page.getByRole("dialog", { name: "Search" });
    await dialog.waitFor();
    const field = dialog.getByRole("combobox", { name: "Search products" });
    await page.waitForFunction(() => {
      const input = document.querySelector('[role="dialog"] input[role="combobox"]');
      return !!input && Object.keys(input).some((key) => key.startsWith("__reactProps"));
    });
    const focused = await field.evaluate((node) => node === document.activeElement);
    await field.fill("শাড়ি");
    await dialog.getByRole("option", { name: /Pistachio Printed/ }).first().waitFor();
    report.journey.steps.push("overlay suggestion");
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    const returned = await page
      .getByRole("button", { name: "Open search" })
      .evaluate((node) => node === document.activeElement);
    report.overlay = { ok: focused && returned, focused, returned };
    report.journey.steps.push(`overlay focus ${focused} returned ${returned}`);
  } catch (error) {
    const message = error instanceof Error ? error.message.split("\n")[0] : String(error);
    report.overlay = { ok: false, detail: message };
    report.journey.steps.push(`overlay FAIL ${message}`);
    process.exitCode = 1;
  }
} catch (error) {
  report.journey.ok = false;
  report.journey.steps.push(`FAIL ${error instanceof Error ? error.message.split("\n")[0] : String(error)}`);
  process.exitCode = 1;
} finally {
  console.log(JSON.stringify(report, null, 2));
  await Promise.race([browser.close(), new Promise((resolve) => setTimeout(resolve, 8000))]);
}

const overlayOnly = process.env.SEARCH_ACCEPTANCE_FROM === "overlay";
const failedGeometry = report.geometry.filter((row) => !row.ok);
if (failedGeometry.length || (!overlayOnly && !report.journey.ok) || !report.overlay.ok) process.exitCode = 1;
