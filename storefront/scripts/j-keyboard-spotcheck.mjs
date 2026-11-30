import { chromium } from "playwright";

const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();
const results = [];

await page.goto("http://127.0.0.1:3011/", { waitUntil: "domcontentloaded" });
await page.keyboard.press("Tab");
results.push({
  route: "/",
  firstTab: await page.evaluate(() => {
    const el = document.activeElement;
    return {
      tag: el?.tagName,
      text: (el?.textContent || "").trim().slice(0, 40),
      href: el?.getAttribute?.("href"),
    };
  }),
});

await page.setViewportSize({ width: 390, height: 844 });
await page.goto("http://127.0.0.1:3011/shop", { waitUntil: "domcontentloaded" });
for (let i = 0; i < 12; i++) await page.keyboard.press("Tab");
results.push({
  route: "/shop@390 after 12 tabs",
  focused: await page.evaluate(() => {
    const el = document.activeElement;
    const cs = el ? getComputedStyle(el) : null;
    return {
      tag: el?.tagName,
      aria: el?.getAttribute("aria-label"),
      id: el?.id,
      outline: cs ? `${cs.outlineStyle} ${cs.outlineWidth}` : null,
    };
  }),
});

await page.setViewportSize({ width: 1280, height: 800 });
await page.goto("http://127.0.0.1:3011/cart", { waitUntil: "domcontentloaded" });
results.push({
  cartLabels: await page.evaluate(() => {
    const ids = ["cart-delivery-district", "cart-delivery-thana", "cart-delivery-postal"];
    return ids.map((id) => {
      const el = document.getElementById(id);
      const label = document.querySelector(`label[for="${id}"]`);
      return { id, exists: Boolean(el), label: label?.textContent?.trim() };
    });
  }),
});

await page.goto("http://127.0.0.1:3011/checkout", { waitUntil: "domcontentloaded" });
results.push({
  checkoutLabels: await page.evaluate(() => {
    const ids = [
      "checkout-full-name",
      "checkout-mobile",
      "checkout-email",
      "checkout-division",
      "checkout-district",
    ];
    return ids.map((id) => ({
      id,
      labeled: Boolean(document.querySelector(`label[for="${id}"]`)),
    }));
  }),
});

await page.goto("http://127.0.0.1:3011/deals", { waitUntil: "domcontentloaded" });
results.push({
  dealsSelects: await page.evaluate(() =>
    [...document.querySelectorAll("select")].map((s) => ({
      id: s.id,
      aria: s.getAttribute("aria-label"),
    })),
  ),
});

console.log(JSON.stringify(results, null, 2));
await browser.close();
