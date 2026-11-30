import type { CmsSection } from "@/types/cms";
import type { Brand, Category, ListingSort } from "@/types/catalog";
import type { ProductCardModel } from "@/types/commerce";
import { productToCardModel } from "@/lib/product-mapper";
import { liveListBrands, liveListCategories, liveSearchProducts } from "@/services/live/catalog-api";
import { apiClient, type ApiData } from "@/lib/api-client";
import { contentArray, contentString } from "@/cms/section-utils";

function dataSourceType(section: CmsSection): string {
  const ds = section.data_source;
  if (ds && typeof ds === "object" && typeof ds.type === "string") return ds.type;
  return "";
}

function dataSourceString(section: CmsSection, key: string): string {
  const ds = section.data_source;
  if (ds && typeof ds === "object") {
    const value = (ds as Record<string, unknown>)[key];
    if (typeof value === "string") return value;
  }
  return "";
}

function limitFrom(section: CmsSection, fallback = 8): number {
  const raw = section.content?.limit;
  const n = typeof raw === "number" ? raw : Number(raw);
  if (Number.isFinite(n) && n > 0) return Math.min(Math.floor(n), 48);
  return fallback;
}

function sortForSource(source: string): ListingSort {
  if (source === "new_arrivals") return "newest";
  if (source === "featured") return "featured";
  return "newest";
}

export async function resolveProductsForSection(section: CmsSection): Promise<ProductCardModel[]> {
  const source = dataSourceType(section) || "featured";
  const limit = limitFrom(section);
  const content = section.content ?? {};

  try {
    // No order-volume ranking exists. Do not relabel featured products as best sellers.
    if (source === "best_sellers" || source === "trending") {
      return [];
    }

    if (source === "manual_products") {
      const slugs = contentArray<string>(content, "product_slugs").filter((s) => typeof s === "string");
      if (slugs.length === 0) return [];
      const cards: ProductCardModel[] = [];
      for (const slug of slugs.slice(0, limit)) {
        const listing = await liveSearchProducts({
          page: 1,
          pageSize: 4,
          q: slug,
          sort: "newest",
        });
        const match = listing.items.find((p) => p.slug === slug) ?? listing.items[0];
        if (match) cards.push(productToCardModel(match));
      }
      return cards;
    }

    const category =
      dataSourceString(section, "category") || contentString(content, "category") || undefined;
    const brandSlug =
      dataSourceString(section, "brand") || contentString(content, "brand") || undefined;

    const listing = await liveSearchProducts({
      page: 1,
      pageSize: limit,
      sort: sortForSource(source),
      featured: source === "featured" ? true : undefined,
      onSale: source === "active_deals" ? true : undefined,
      category,
      brand: brandSlug ? [brandSlug] : undefined,
    });

    return listing.items.map((p) => {
      const card = productToCardModel(p);
      if (p.availability === "out_of_stock") {
        card.availabilityLabel = "Out of stock";
      }
      return card;
    });
  } catch {
    return [];
  }
}

export async function resolveCategoriesForSection(section: CmsSection): Promise<Category[]> {
  const source = dataSourceType(section);
  const content = section.content ?? {};
  try {
    const all = await liveListCategories({
      homepage: source === "homepage_categories" || source === "" || source === "manual_categories",
    });
    const slugs = contentArray<string>(content, "category_slugs").filter((s) => typeof s === "string");
    if (slugs.length > 0) {
      const set = new Set(slugs);
      return all.filter((c) => set.has(c.slug));
    }
    return all;
  } catch {
    return [];
  }
}

export async function resolveBrandsForSection(section: CmsSection): Promise<Brand[]> {
  const content = section.content ?? {};
  try {
    const all = await liveListBrands();
    const slugs = contentArray<string>(content, "brand_slugs").filter((s) => typeof s === "string");
    if (slugs.length > 0) {
      const set = new Set(slugs);
      return all.filter((b) => set.has(b.slug));
    }
    return all;
  } catch {
    return [];
  }
}

export type PublicCampaign = {
  id: number;
  name: string;
  slug?: string | null;
  is_flash_sale?: boolean;
  starts_at?: string | null;
  ends_at?: string | null;
  meta?: { headline?: string | null; cta_label?: string | null; cta_href?: string | null };
};

export async function resolveActiveCampaigns(flashOnly = false): Promise<PublicCampaign[]> {
  try {
    const qs = flashOnly ? "?flash_only=1" : "";
    const res = await apiClient<ApiData<PublicCampaign[]>>({
      path: `/promotions/campaigns/active${qs}`,
    });
    return Array.isArray(res.data) ? res.data : [];
  } catch {
    return [];
  }
}
