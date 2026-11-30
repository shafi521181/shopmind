/* ShopMind AI storefront service worker (PWA-1).
 * Keep rules aligned with src/lib/pwa/cache-policy.ts
 * Never caches authenticated API, cart, checkout, payment, or customer data.
 */
const STATIC_CACHE_PREFIX = "shopmind-static-";
const STATIC_CACHE_VERSION = "v1";
const STATIC_CACHE_NAME = STATIC_CACHE_PREFIX + STATIC_CACHE_VERSION;
const OFFLINE_URL = "/offline.html";

const PRECACHE_URLS = [
  OFFLINE_URL,
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/favicon.ico",
];

const SENSITIVE_PREFIXES = [
  "/checkout",
  "/account",
  "/orders",
  "/login",
  "/register",
  "/wishlist",
  "/cart",
  "/api/",
  "/sanctum/",
];

const SENSITIVE_FRAGMENTS = ["payment", "sandbox-pay", "password"];

function isSensitivePath(pathname) {
  const path = pathname.toLowerCase();
  if (SENSITIVE_PREFIXES.some((p) => path === p || path.startsWith(p))) return true;
  return SENSITIVE_FRAGMENTS.some((frag) => path.includes(frag));
}

function isVersionedStaticAsset(pathname) {
  return (
    pathname.startsWith("/_next/static/") ||
    pathname.startsWith("/icons/") ||
    pathname === "/favicon.ico" ||
    pathname === OFFLINE_URL ||
    pathname.endsWith(".webmanifest")
  );
}

function shouldCacheRequest(request, url) {
  if (request.method !== "GET") return false;
  if (request.headers.get("authorization")) return false;
  if (request.cache === "no-store") return false;
  if (url.origin !== self.location.origin) return false;
  if (isSensitivePath(url.pathname)) return false;
  return isVersionedStaticAsset(url.pathname);
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(STATIC_CACHE_PREFIX) && key !== STATIC_CACHE_NAME)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // Never intercept cross-origin (API, CDNs with credentials, payment hosts).
  if (url.origin !== self.location.origin) return;

  if (isSensitivePath(url.pathname)) {
    // Network only — no cache fallback that could show stale commerce state.
    event.respondWith(
      fetch(request).catch(() => {
        if (request.mode === "navigate") {
          return caches.match(OFFLINE_URL).then((r) => r || Response.error());
        }
        return Response.error();
      }),
    );
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => response)
        .catch(() => caches.match(OFFLINE_URL).then((r) => r || Response.error())),
    );
    return;
  }

  if (!shouldCacheRequest(request, url)) {
    return;
  }

  event.respondWith(
    caches.open(STATIC_CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) {
        cache.put(request, response.clone());
      }
      return response;
    }),
  );
});
