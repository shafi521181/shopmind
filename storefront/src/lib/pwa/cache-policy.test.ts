import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  isSensitivePath,
  isVersionedStaticAsset,
  OFFLINE_URL,
  shouldCacheResponse,
  shouldUseOfflineFallback,
  STATIC_CACHE_NAME,
} from "./cache-policy";
import manifest from "@/app/manifest";

describe("PWA-1 manifest", () => {
  it("exposes ShopMind branding, theme, display, and icon sizes", () => {
    const m = manifest();
    expect(m.name).toBe("ShopMind AI");
    expect(m.short_name).toBe("ShopMind");
    expect(m.theme_color).toBe("#5634D9");
    expect(m.display).toBe("standalone");
    expect(m.start_url).toBe("/");
    expect(m.icons?.some((i) => i.sizes === "192x192")).toBe(true);
    expect(m.icons?.some((i) => i.sizes === "512x512")).toBe(true);
  });
});

describe("PWA-1 cache policy", () => {
  it("never caches checkout, cart, account, auth, or API paths", () => {
    for (const pathname of [
      "/checkout",
      "/checkout/review",
      "/account",
      "/orders/123",
      "/login",
      "/register",
      "/wishlist",
      "/cart",
      "/api/v1/cart",
      "/sanctum/csrf-cookie",
      "/checkout/sandbox-pay",
    ]) {
      expect(isSensitivePath(pathname)).toBe(true);
      expect(shouldCacheResponse({ method: "GET", url: `https://shop.test${pathname}` })).toBe(
        false,
      );
    }
  });

  it("allows only versioned static assets to be cached", () => {
    expect(isVersionedStaticAsset("/_next/static/chunks/app.js")).toBe(true);
    expect(isVersionedStaticAsset("/icons/icon-192.png")).toBe(true);
    expect(shouldCacheResponse({ method: "GET", url: "https://shop.test/_next/static/css/a.css" })).toBe(
      true,
    );
    expect(shouldCacheResponse({ method: "GET", url: "https://shop.test/products/tee" })).toBe(
      false,
    );
    expect(
      shouldCacheResponse({
        method: "GET",
        url: "https://shop.test/_next/static/a.js",
        hasAuthorization: true,
      }),
    ).toBe(false);
    expect(shouldCacheResponse({ method: "POST", url: "https://shop.test/_next/static/a.js" })).toBe(
      false,
    );
  });

  it("uses branded offline fallback for public navigations only", () => {
    expect(OFFLINE_URL).toBe("/offline.html");
    expect(shouldUseOfflineFallback("/")).toBe(true);
    expect(shouldUseOfflineFallback("/shop")).toBe(true);
    expect(shouldUseOfflineFallback("/checkout")).toBe(false);
    expect(STATIC_CACHE_NAME).toBe("shopmind-static-v1");
  });
});

describe("PWA-1 service worker source", () => {
  it("declares sensitive route bans and skipWaiting update path", () => {
    const sw = readFileSync(path.resolve(process.cwd(), "public/sw.js"), "utf8");
    expect(sw).toContain("shopmind-static-");
    expect(sw).toContain("/checkout");
    expect(sw).toContain("/api/");
    expect(sw).toContain("SKIP_WAITING");
    expect(sw).toContain("Never caches authenticated API");
    expect(sw).toContain(OFFLINE_URL);
  });

  it("ships branded offline fallback without inventing commerce facts", () => {
    const html = readFileSync(path.resolve(process.cwd(), "public/offline.html"), "utf8");
    expect(html).toContain("ShopMind AI");
    expect(html).toContain("#5634D9");
    expect(html).toContain("online-only");
    expect(html.toLowerCase()).not.toContain("in stock");
    expect(html.toLowerCase()).not.toContain("৳");
  });
});
