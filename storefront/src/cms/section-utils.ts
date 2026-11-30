import { isSafeHtmlUrl } from "@/lib/safe-html";
import type { CmsDevice, CmsSection, CmsVisibility } from "@/types/cms";

export function isSectionEnabled(section: CmsSection): boolean {
  return section.is_enabled !== false;
}

export function isVisibleOnDevice(visibility: CmsVisibility | null | undefined, device: CmsDevice): boolean {
  if (!visibility) return true;
  if (device === "mobile") return visibility.mobile !== false;
  return visibility.desktop !== false;
}

/**
 * Deterministic public section list: enabled + device visibility + sort_order.
 */
export function filterPublicSections(
  sections: CmsSection[] | undefined | null,
  device: CmsDevice = "desktop",
): CmsSection[] {
  return (sections ?? [])
    .filter((s) => isSectionEnabled(s) && isVisibleOnDevice(s.visibility, device))
    .slice()
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
}

export function contentString(content: Record<string, unknown> | null | undefined, key: string): string {
  const value = content?.[key];
  return typeof value === "string" ? value : "";
}

export function contentArray<T = Record<string, unknown>>(
  content: Record<string, unknown> | null | undefined,
  key: string,
): T[] {
  const value = content?.[key];
  return Array.isArray(value) ? (value as T[]) : [];
}

/** Drop javascript:/data:/protocol-relative CMS CTAs. */
export function safeCmsHref(href: string | undefined | null, fallback?: string): string | undefined {
  if (!href || typeof href !== "string") return fallback;
  if (!isSafeHtmlUrl(href, "href")) return fallback;
  return href;
}

export function asCta(
  value: unknown,
): { label?: string; href?: string } | null {
  if (!value || typeof value !== "object") return null;
  const cta = value as { label?: unknown; href?: unknown };
  const href = typeof cta.href === "string" ? safeCmsHref(cta.href) : undefined;
  return {
    label: typeof cta.label === "string" ? cta.label : undefined,
    href,
  };
}
