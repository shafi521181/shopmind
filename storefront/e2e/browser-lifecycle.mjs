/**
 * Bounded clean-browser lifecycle check.
 * Exit 0: page loaded and browser.close() resolved.
 * Exit 2: assertions passed, but close timed out and the browser process was killed.
 * Exit 1: the page did not load cleanly.
 */
import { chromium } from "@playwright/test";

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000";

async function bounded(name, action) {
  const result = await Promise.race([
    action()
      .then(() => "ok")
      .catch((error) => `error:${error instanceof Error ? error.message.split("\n")[0] : String(error)}`),
    new Promise((resolve) => setTimeout(() => resolve("timeout"), 5000)),
  ]);
  return `${name}:${result}`;
}

const started = Date.now();
const browser = await chromium.launch({ channel: "msedge", headless: true, timeout: 20_000 });
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await context.newPage();
const consoleErrors = [];
page.on("pageerror", (error) => consoleErrors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") consoleErrors.push(message.text());
});

let title = "";
let cursorRefs = -1;
let ua = "";
try {
  await page.goto(baseURL + "/", { waitUntil: "domcontentloaded", timeout: 45_000 });
  title = await page.title();
  cursorRefs = await page.locator("[data-cursor-ref]").count();
  ua = await page.evaluate(() => navigator.userAgent);
} catch (error) {
  console.log(JSON.stringify({ ok: false, error: error instanceof Error ? error.message.split("\n")[0] : String(error) }));
  const child = typeof browser.process === "function" ? browser.process() : null;
  child?.kill();
  process.exit(1);
}

const mode = process.env.CLOSE_MODE ?? "ordered";
const cleanup = [];
if (mode === "browser-only") {
  cleanup.push(await bounded("browser", () => browser.close()));
} else {
  cleanup.push(await bounded("page", () => page.close({ runBeforeUnload: false })));
  cleanup.push(await bounded("context", () => context.close()));
  cleanup.push(await bounded("browser", () => browser.close()));
}
const forcedKill = cleanup.some((step) => step.endsWith(":timeout"));

const hydration = consoleErrors.filter((line) => /hydration|did not match/i.test(line));
const appErrors = consoleErrors.filter((line) => !/favicon|Download the React DevTools/i.test(line));
const loaded = title.includes("ShopMind") && cursorRefs === 0;
const report = {
  ok: loaded && !forcedKill,
  loaded,
  title,
  cursorRefs,
  ua,
  hydration,
  appErrors,
  cleanup,
  forcedKill,
  processKind: typeof browser.process,
  ms: Date.now() - started,
};
console.log(JSON.stringify(report));
if (forcedKill) {
  try {
    const proc = browser.process;
    const child = typeof proc === "function" ? proc.call(browser) : proc;
    if (child && typeof child.kill === "function") child.kill();
  } catch {
    // The close timeout is already recorded. A failed kill must not hide that result.
  }
}
process.exit(!loaded ? 1 : forcedKill ? 2 : 0);
