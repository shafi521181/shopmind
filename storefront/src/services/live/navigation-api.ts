import { apiClient, type ApiData } from "@/lib/api-client";

export type PublicNavItem = {
  id: number;
  parent_id?: number | null;
  label: string;
  link_type?: string;
  link_value?: string | null;
  sort_order?: number;
  meta?: Record<string, unknown> | null;
};

export type PublicNavMenu = {
  location: string;
  name: string;
  locale: string;
  items: PublicNavItem[];
};

export async function livePublishedNavigation(
  location: string,
  locale = "en",
): Promise<PublicNavMenu | null> {
  const res = await apiClient<ApiData<{ menu: PublicNavMenu | null }>>({
    path: `/cms/navigation/${encodeURIComponent(location)}?locale=${encodeURIComponent(locale)}`,
  });
  return res.data.menu ?? null;
}

export function navItemHref(item: PublicNavItem): string {
  const value = item.link_value?.trim() || "/";
  if (item.link_type === "url" || !item.link_type) {
    return value.startsWith("/") || value.startsWith("http") ? value : `/${value}`;
  }
  if (item.link_type === "page") {
    return value === "home" ? "/" : `/${value.replace(/^\//, "")}`;
  }
  if (item.link_type === "category") {
    return `/categories/${value.replace(/^\//, "")}`;
  }
  if (item.link_type === "brand") {
    return `/brands/${value.replace(/^\//, "")}`;
  }
  return value.startsWith("/") ? value : `/${value}`;
}
