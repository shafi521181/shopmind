import { describe, expect, it, vi, beforeEach } from "vitest";
import type { CmsSection } from "@/types/cms";

vi.mock("@/services/live/catalog-api", () => ({
  liveSearchProducts: vi.fn(async () => ({
    source: "api",
    items: [
      {
        id: "1",
        slug: "silk-scarf",
        title: "Silk Scarf",
        brandId: "b1",
        categoryId: "c1",
        price: { amount: 1200, currency: "BDT" },
        availability: "in_stock",
        imageUrl: "/placeholders/product.svg",
        imageAlt: "Silk Scarf",
        gallery: [],
        attributes: [],
        variants: [],
        createdAt: new Date().toISOString(),
        relatedProductIds: [],
      },
    ],
    total: 1,
    page: 1,
    pageSize: 8,
    pageCount: 1,
    facets: [],
    query: { page: 1, pageSize: 8, sort: "featured" },
  })),
  liveListCategories: vi.fn(async () => [
    {
      id: "10",
      slug: "fashion-silks",
      title: "Fashion Silks",
      description: "Soft goods",
      imageUrl: "/placeholders/product.svg",
      imageAlt: "Fashion Silks",
    },
  ]),
  liveListBrands: vi.fn(async () => [{ id: "20", slug: "atelier", name: "Atelier" }]),
}));

vi.mock("@/lib/api-client", () => ({
  apiClient: vi.fn(async () => ({
    data: [
      {
        id: 1,
        name: "Flash",
        is_flash_sale: true,
        ends_at: new Date(Date.now() + 86400000).toISOString(),
        meta: { headline: "Flash" },
      },
    ],
  })),
}));

import {
  resolveActiveCampaigns,
  resolveBrandsForSection,
  resolveCategoriesForSection,
  resolveProductsForSection,
} from "@/cms/commerce-data";

function section(partial: Partial<CmsSection> & Pick<CmsSection, "key" | "type">): CmsSection {
  return {
    sort_order: 0,
    is_enabled: true,
    content: {},
    ...partial,
  };
}

describe("commerce-data resolvers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("resolves featured products without inventing prices", async () => {
    const products = await resolveProductsForSection(
      section({
        key: "rail",
        type: "product_rail",
        data_source: { type: "featured" },
        content: { limit: 4 },
      }),
    );
    expect(products).toHaveLength(1);
    expect(products[0]?.price.amount).toBe(1200);
    expect(products[0]?.slug).toBe("silk-scarf");
  });

  it("resolves categories and brands from catalog APIs", async () => {
    const categories = await resolveCategoriesForSection(
      section({ key: "cats", type: "category_grid", data_source: { type: "homepage_categories" } }),
    );
    const brands = await resolveBrandsForSection(
      section({ key: "brands", type: "brand_grid", content: {} }),
    );
    expect(categories[0]?.slug).toBe("fashion-silks");
    expect(brands[0]?.slug).toBe("atelier");
  });

  it("loads active campaigns for flash deals", async () => {
    const campaigns = await resolveActiveCampaigns(true);
    expect(campaigns).toHaveLength(1);
    expect(campaigns[0]?.name).toBe("Flash");
  });
});
