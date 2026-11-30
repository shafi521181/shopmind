import { env } from "@/config/env";

/** Absolute public storefront URL (no trailing slash on origin). */
export function absoluteUrl(path = "/"): string {
  const base = env.appUrl.replace(/\/$/, "");
  if (!path || path === "/") return `${base}/`;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${base}${normalized}`;
}

/**
 * Canonical listing URL — strips filter/sort/q noise to avoid duplicate content.
 * Pagination (`page`) is also stripped so filtered/paginated views point at the clean listing.
 */
export function listingCanonicalPath(
  pathname: string,
  _searchParams?: Record<string, string | string[] | undefined>,
): string {
  const clean = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return clean.split("?")[0] || "/";
}

export function productCanonicalPath(slug: string): string {
  return `/products/${slug}`;
}

export function categoryCanonicalPath(slug: string): string {
  return `/categories/${slug}`;
}

export function brandCanonicalPath(slug: string): string {
  return `/brands/${slug}`;
}
