/** PWA-1 cache rules — keep in sync with `public/sw.js`. */

export const STATIC_CACHE_PREFIX = "shopmind-static-";
export const STATIC_CACHE_VERSION = "v1";
export const STATIC_CACHE_NAME = `${STATIC_CACHE_PREFIX}${STATIC_CACHE_VERSION}`;

export const OFFLINE_URL = "/offline.html";

/** Same-origin paths that must never be served from a stale PWA cache. */
export const SENSITIVE_PATH_PREFIXES = [
  "/checkout",
  "/account",
  "/orders",
  "/login",
  "/register",
  "/wishlist",
  "/cart",
  "/api/",
  "/sanctum/",
] as const;

/** Path substrings that indicate commerce/auth mutation surfaces. */
export const SENSITIVE_PATH_FRAGMENTS = [
  "payment",
  "sandbox-pay",
  "password",
] as const;

export function isSensitivePath(pathname: string): boolean {
  const path = pathname.toLowerCase();
  if (SENSITIVE_PATH_PREFIXES.some((p) => path === p || path.startsWith(p))) {
    return true;
  }
  return SENSITIVE_PATH_FRAGMENTS.some((frag) => path.includes(frag));
}

export function isVersionedStaticAsset(pathname: string): boolean {
  return (
    pathname.startsWith("/_next/static/") ||
    pathname.startsWith("/icons/") ||
    pathname === "/favicon.ico" ||
    pathname === "/offline.html" ||
    pathname.endsWith(".webmanifest")
  );
}

/**
 * Never cache cross-origin API, credentialed requests, or non-GET.
 * Static same-origin GETs for versioned assets are safe to cache.
 */
export function shouldCacheResponse(input: {
  method: string;
  url: string;
  requestCache?: RequestCache;
  hasAuthorization?: boolean;
}): boolean {
  if (input.method.toUpperCase() !== "GET") return false;
  if (input.hasAuthorization) return false;
  if (input.requestCache === "no-store") return false;

  let parsed: URL;
  try {
    parsed = new URL(input.url, "http://localhost");
  } catch {
    return false;
  }

  if (isSensitivePath(parsed.pathname)) return false;

  // Only versioned static assets — never HTML app shells for commerce.
  return isVersionedStaticAsset(parsed.pathname);
}

export function shouldUseOfflineFallback(pathname: string): boolean {
  return !isSensitivePath(pathname);
}
