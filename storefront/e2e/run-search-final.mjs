/**
 * Final clean-browser acceptance for AI-2C.3.
 * Functional result and browser.close() result are reported separately.
 * Exit 0: assertions passed and browser.close() resolved.
 * Exit 2: assertions passed, browser.close() timed out.
 * Exit 1: an assertion failed.
 */
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000";
const widths = [320, 375, 390, 430, 768, 1024, 1440];

function intersects(a, b) {
  if (!a || !b) return false;
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

async function bounded(name, action) {
  const result = await Promise.race([
    action()
      .then(() => "ok")
      .catch((error) => `error:${error instanceof Error ? error.message.split("\n")[0] : String(error)}`),
    new Promise((resolve) => setTimeout(() => resolve("timeout"), 5000)),
  ]);
  return `${name}:${result}`;
}

async function axeRegion(page, include) {
  const results = await new AxeBuilder({ page }).include(include).analyze();
  return results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    nodes: violation.nodes.length,
    targets: violation.nodes.slice(0, 3).map((node) => node.target.join(" ")),
  }));
}

const report = {
  browser: null,
  steps: [],
  errors: [],
  failedRequests: [],
  hydration: [],
  geometry: [],
  overlay: null,
  axe: {},
  cleanup: [],
};

const browser = await chromium.launch({ channel: "msedge", headless: true, timeout: 20_000 });
const context = await browser.newContext();
const page = await context.newPage();
page.setDefaultTimeout(25_000);
page.on("pageerror", (error) => report.errors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") report.errors.push(message.text());
});
page.on("response", (response) => {
  const url = response.url();
  if (response.status() >= 500 && /\/api\/|\/search|\/products|\/cart/.test(url)) {
    report.failedRequests.push(`${response.status()} ${url}`);
  }
});

let exitCode = 0;
try {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(baseURL + "/", { waitUntil: "domcontentloaded", timeout: 45_000 });
  report.browser = {
    ua: await page.evaluate(() => navigator.userAgent),
    headless: true,
    baseURL,
    cursorRefs: await page.locator("[data-cursor-ref]").count(),
  };
  if (report.browser.cursorRefs !== 0) throw new Error(`IDE attributes present: ${report.browser.cursorRefs}`);
  await page.waitForFunction(() => {
    const input = document.querySelector('input[role="combobox"]');
    return !!input && Object.keys(input).some((key) => key.startsWith("__reactProps"));
  });

  const search = page.getByRole("combobox", { name: "Search products" });
  const listbox = () => page.getByRole("listbox", { name: "Search suggestions" });
  const section = (name) => listbox().getByRole("group", { name, exact: true });

  await search.click();
  await search.fill("aar");
  await section("Brands").getByRole("option", { name: "Aarong", exact: true }).waitFor();
  report.steps.push("brand suggestion");
  await search.fill("sare");
  const queryOption = section("Suggestions").getByRole("option", { name: "saree", exact: true });
  await queryOption.waitFor();
  report.steps.push("query suggestion");
  await section("Products").getByRole("option", { name: /Pistachio Printed and Appliqued Cotton Saree/ }).waitFor();
  report.steps.push("product suggestion");
  await section("Categories").getByRole("option", { name: "saree", exact: true }).waitFor();
  report.steps.push("category suggestion");
  await search.press("ArrowDown");
  const selected = await queryOption.getAttribute("aria-selected");
  if (selected !== "true") throw new Error(`active suggestion was ${selected}`);
  report.steps.push("arrowdown selects saree");
  await search.press("Enter");
  await page.waitForURL(/\/search\?q=saree/);
  const content = page.locator("#main-content");
  await content.getByRole("link", { name: "Pistachio Printed and Appliqued Cotton Saree", exact: true }).waitFor();
  report.steps.push("english results");
  report.axe.resultsForm = await axeRegion(page, "#main-content form[role='search']");

  await page.goto(baseURL + "/search?q=" + encodeURIComponent("শাড়ি"), { waitUntil: "domcontentloaded" });
  await page.locator("#main-content").getByRole("link", { name: "Pistachio Printed and Appliqued Cotton Saree", exact: true }).waitFor();
  report.steps.push("bangla results");

  for (const width of widths) {
    const height = width < 768 ? 812 : 900;
    await page.setViewportSize({ width, height });
    await page.goto(baseURL + "/search?q=saree", { waitUntil: "domcontentloaded" });
    const clear = page.locator("#main-content").getByRole("button", { name: "Clear Search", exact: true });
    const pill = page.getByRole("button", { name: /item\(s\)/ });
    await clear.waitFor();
    await pill.waitFor();
    await clear.scrollIntoViewIfNeeded();
    const boxes = await page.evaluate(() => {
      const clearNode = document.querySelector('#main-content button[aria-label="Clear Search"]');
      const pillNode = [...document.querySelectorAll("button")].find((node) => /item\(s\)/.test(node.getAttribute("aria-label") ?? ""));
      const rect = (node) => {
        if (!node) return null;
        const box = node.getBoundingClientRect();
        return { x: box.x, y: box.y, width: box.width, height: box.height };
      };
      return {
        clear: rect(clearNode),
        pill: rect(pillNode),
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        viewport: { width: window.innerWidth, height: window.innerHeight },
      };
    });
    const overlap = intersects(boxes.clear, boxes.pill);
    report.geometry.push({
      width,
      ...boxes,
      overlap,
      ok: Boolean(boxes.clear && boxes.pill) && !overlap && !boxes.overflow,
    });
  }
  report.steps.push("geometry");

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(baseURL + "/products/pistachio-printed-and-appliqued-cotton-saree", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "Pistachio Printed and Appliqued Cotton Saree" }).first().waitFor();
  await page.waitForFunction(() => {
    const button = [...document.querySelectorAll("button")].find((node) => (node.textContent ?? "").includes("Add to Bag"));
    return !!button && Object.keys(button).some((key) => key.startsWith("__reactProps"));
  });
  const purchase = page.locator("#main-content");
  await purchase.getByRole("listbox", { name: "Product variants" }).getByRole("option", { name: "Green", exact: true }).click();
  await purchase.getByText(/2,250/).first().waitFor();
  report.steps.push("green price");
  const added = page.waitForResponse((response) => response.url().includes("/cart/items") && response.request().method() === "POST");
  await purchase.getByRole("button", { name: /^Add to Bag —/ }).click();
  report.steps.push(`add ${(await added).status()}`);
  await page.goto(baseURL + "/cart", { waitUntil: "domcontentloaded" });
  const bag = page.locator("#main-content");
  await bag.getByText("Pistachio Printed and Appliqued Cotton Saree", { exact: true }).waitFor();
  report.steps.push("cart line");
  const removed = page.waitForResponse((response) => /\/cart\/items\/\d+/.test(response.url()) && response.request().method() === "DELETE");
  await bag.getByRole("button", { name: "Remove", exact: true }).click();
  report.steps.push(`remove ${(await removed).status()}`);
  await bag.getByText("Your shopping bag is empty.", { exact: true }).waitFor();
  report.steps.push("cart empty");

  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(baseURL + "/", { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => {
    const button = [...document.querySelectorAll("button")].find((node) => node.getAttribute("aria-label") === "Open search");
    return !!button && Object.keys(button).some((key) => key.startsWith("__reactProps"));
  });
  await page.getByRole("button", { name: "Open search" }).click();
  const dialog = page.getByRole("dialog", { name: "Search" });
  await dialog.waitFor();
  const field = dialog.getByRole("combobox", { name: "Search products" });
  const focused = await field.evaluate((node) => node === document.activeElement);
  await field.fill("শাড়ি");
  await dialog.getByRole("listbox", { name: "Search suggestions" }).getByRole("option", { name: /Pistachio Printed and Appliqued Cotton Saree/ }).waitFor();
  report.axe.dialog = await axeRegion(page, "[role='dialog'][aria-label='Search']");
  await dialog.getByRole("button", { name: "Close search" }).focus();
  await page.keyboard.press("Tab");
  const wrapped = await field.evaluate((node) => node === document.activeElement);
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  const returned = await page.getByRole("button", { name: "Open search" }).evaluate((node) => node === document.activeElement);
  report.overlay = { focused, suggestion: true, tabWrappedToField: wrapped, returned };
  report.steps.push("overlay");
} catch (error) {
  exitCode = 1;
  report.steps.push(`FAIL ${error instanceof Error ? error.message.split("\n")[0] : String(error)}`);
}

report.hydration = report.errors.filter((line) => /hydration|did not match/i.test(line));
report.errors = report.errors.filter((line) => !/favicon|Download the React DevTools/i.test(line));
const seriousAxe = Object.values(report.axe)
  .flat()
  .filter((item) => item && (item.impact === "serious" || item.impact === "critical"));
if (exitCode === 0 && (report.failedRequests.length || report.hydration.length || report.geometry.some((row) => !row.ok) || !report.overlay?.returned || seriousAxe.length)) {
  exitCode = 1;
}

report.cleanup.push(await bounded("page", () => page.close({ runBeforeUnload: false })));
report.cleanup.push(await bounded("context", () => context.close()));
report.cleanup.push(await bounded("browser", () => browser.close()));
const forcedKill = report.cleanup.some((step) => step.endsWith(":timeout"));
report.forcedKill = forcedKill;
report.functionalOk = exitCode === 0;
console.log(JSON.stringify(report, null, 2));
if (forcedKill) {
  try {
    const proc = browser.process;
    const child = typeof proc === "function" ? proc.call(browser) : proc;
    if (child && typeof child.kill === "function") child.kill();
  } catch {
    // Recorded as a close timeout.
  }
}
process.exit(exitCode === 0 && forcedKill ? 2 : exitCode);
