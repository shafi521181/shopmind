import { footerGroups, primaryNav, type FooterGroup, type NavItem } from "@/config/navigation";
import { livePublishedNavigation, navItemHref } from "@/services/live/navigation-api";

function mapPrimary(items: { id: number; parent_id?: number | null; label: string; link_value?: string | null; link_type?: string }[]): NavItem[] {
  const childrenOf = (parentId: number) =>
    items
      .filter((i) => i.parent_id === parentId)
      .map((i) => ({
        id: String(i.id),
        label: i.label,
        href: navItemHref(i),
        match: "prefix" as const,
      }));

  return items
    .filter((i) => !i.parent_id)
    .map((i) => {
      const children = childrenOf(i.id);
      return {
        id: String(i.id),
        label: i.label,
        href: navItemHref(i),
        match: "prefix" as const,
        ...(children.length ? { children } : {}),
      };
    });
}

function mapFooterGroups(
  items: { id: number; parent_id?: number | null; label: string; link_value?: string | null; link_type?: string; meta?: Record<string, unknown> | null }[],
): FooterGroup[] {
  const roots = items.filter((i) => !i.parent_id);
  if (roots.length === 0) return footerGroups;

  // If CMS stores flat footer links, group under a single Shop column.
  const hasChildren = items.some((i) => i.parent_id);
  if (!hasChildren) {
    return [
      {
        id: "cms-footer",
        title: "Explore",
        links: roots.map((i) => ({
          id: String(i.id),
          label: i.label,
          href: navItemHref(i),
        })),
      },
    ];
  }

  return roots.map((root) => ({
    id: String(root.id),
    title: root.label,
    links: items
      .filter((i) => i.parent_id === root.id)
      .map((i) => ({
        id: String(i.id),
        label: i.label,
        href: navItemHref(i),
      })),
  }));
}

/**
 * Header chrome. Live CMS menus preferred; unpublished/empty menus soft-fall back
 * to static config links (not commerce product/price fixtures) so the shell never 500s.
 */
export async function resolvePrimaryNav(locale = "en"): Promise<NavItem[]> {
  try {
    const menu = await livePublishedNavigation("header", locale);
    if (menu?.items?.length) {
      const mapped = mapPrimary(menu.items);
      if (mapped.length) return mapped;
    }
  } catch {
    // Soft-fallback to static chrome below.
  }
  return primaryNav;
}

/**
 * Footer chrome — same soft-fallback policy as header (shell resilience, not catalog fixtures).
 */
export async function resolveFooterGroups(locale = "en"): Promise<FooterGroup[]> {
  try {
    const menu = await livePublishedNavigation("footer", locale);
    if (menu?.items?.length) {
      const mapped = mapFooterGroups(menu.items);
      if (mapped.length) return mapped;
    }
  } catch {
    // Soft-fallback to static chrome below.
  }
  return footerGroups;
}
