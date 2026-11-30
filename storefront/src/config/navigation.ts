/**
 * Canonical ShopMind AI storefront navigation.
 * Source of truth: Homepage / Catalogy / PDP-B Stitch headers.
 * Rejected variants: AI Studio nav (Storefront/Collections/Catalog), Lumière-branded chrome.
 */

export type NavItem = {
  id: string;
  label: string;
  href: string;
  match?: "exact" | "prefix";
  /** Nested mega-menu children when CMS provides parent_id links */
  children?: NavItem[];
};

export type FooterLink = {
  id: string;
  label: string;
  href: string;
};

export type FooterGroup = {
  id: string;
  title: string;
  links: FooterLink[];
};

export type AnnouncementContent = {
  id: string;
  message: string;
  href?: string;
  hrefLabel?: string;
  /** CMS-ready flag — when false, bar is hidden */
  enabled: boolean;
};

/** Primary desktop/mobile navigation (canonical). */
export const primaryNav: NavItem[] = [
  { id: "shop", label: "Shop", href: "/shop", match: "prefix" },
  { id: "categories", label: "Categories", href: "/categories", match: "prefix" },
  { id: "new-arrivals", label: "New Arrivals", href: "/shop?sort=newest", match: "exact" },
  {
    id: "best-sellers",
    label: "Featured",
    href: "/shop?sort=best_selling",
    match: "exact",
  },
  { id: "deals", label: "Deals", href: "/deals", match: "prefix" },
  { id: "brands", label: "Brands", href: "/brands", match: "prefix" },
];

export const defaultAnnouncement: AnnouncementContent = {
  id: "announcement-default",
  enabled: true,
  message: "Shipping options and fees confirm at checkout",
};

/** Simplified footer — no duplicated promo strips or dual-brand copy. */
export const footerGroups: FooterGroup[] = [
  {
    id: "shop",
    title: "Shop",
    links: [
      { id: "all", label: "All products", href: "/shop" },
      { id: "categories", label: "Categories", href: "/categories" },
      { id: "brands", label: "Brands", href: "/brands" },
      { id: "deals", label: "Deals & offers", href: "/deals" },
      { id: "journal", label: "Journal", href: "/journal" },
    ],
  },
  {
    id: "help",
    title: "Help",
    links: [
      { id: "support", label: "Help center", href: "/help" },
      { id: "track", label: "Track order", href: "/orders/track" },
      { id: "contact", label: "Contact", href: "/contact" },
      { id: "corporate", label: "Corporate / bulk", href: "/corporate" },
      { id: "ai", label: "AI shopping assistant", href: "/ai" },
    ],
  },
  {
    id: "company",
    title: "Company",
    links: [
      { id: "about", label: "About", href: "/about" },
      { id: "shipping", label: "Shipping", href: "/policies/shipping" },
      { id: "returns", label: "Returns & refunds", href: "/policies/returns" },
      { id: "privacy", label: "Privacy", href: "/policies/privacy" },
      { id: "terms", label: "Terms", href: "/policies/terms" },
    ],
  },
];

export const footerContact = {
  email: "support@shopmind.ai",
  phone: "+880 9612 000 888",
  note: "Contact details are configurable placeholders until CMS/settings are connected.",
} as const;

export function isNavActive(
  pathname: string,
  search: string,
  item: NavItem,
): boolean {
  const normalizedSearch = search.startsWith("?") || search === "" ? search : `?${search}`;
  const full = `${pathname}${normalizedSearch}`;

  if (item.match === "exact") {
    if (item.href.includes("?")) {
      return full === item.href;
    }
    return pathname === item.href && (!normalizedSearch || normalizedSearch === "?");
  }

  if (item.href.includes("?")) {
    return full === item.href || full.startsWith(`${item.href}&`);
  }

  // Prefer sort-specific Shop siblings over bare Shop when query matches them
  if (item.id === "shop" && pathname === "/shop") {
    const sort = new URLSearchParams(normalizedSearch.replace(/^\?/, "")).get("sort");
    if (sort === "newest" || sort === "best_selling") return false;
  }

  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
