import { describe, expect, it, vi, beforeEach } from "vitest";
import { getHomepagePayload } from "./homepage";
import { homepageFixture } from "@/data/fixtures/homepage";

vi.mock("@/services/catalog", () => ({
  searchProducts: vi.fn(),
  listBrands: vi.fn(),
  listCategories: vi.fn(),
}));

vi.mock("@/services/live/cms-api", () => ({
  liveCmsArticles: vi.fn(),
  liveHomepage: vi.fn(),
}));

vi.mock("@/services/live/catalog-api", () => ({
  liveListCategories: vi.fn(),
}));

vi.mock("@/cms/commerce-data", () => ({
  resolveActiveCampaigns: vi.fn().mockResolvedValue([]),
}));

import { listBrands, listCategories, searchProducts } from "./catalog";
import { liveCmsArticles, liveHomepage } from "./live/cms-api";
import { resolveActiveCampaigns } from "@/cms/commerce-data";

const allFixtureProducts = [
  ...homepageFixture.featuredProducts,
  ...homepageFixture.trendingProducts,
  ...homepageFixture.aiProducts,
  ...homepageFixture.newArrivals.products,
];

function mockEmptyCatalog() {
  vi.mocked(searchProducts).mockResolvedValue({
    source: "api",
    items: [],
    total: 0,
    page: 1,
    pageSize: 8,
    pageCount: 0,
    facets: [],
    query: { page: 1, pageSize: 8, sort: "newest" },
  });
  vi.mocked(listBrands).mockResolvedValue([]);
  vi.mocked(listCategories).mockResolvedValue([]);
  vi.mocked(liveCmsArticles).mockResolvedValue({ data: [] } as never);
  vi.mocked(liveHomepage).mockResolvedValue({
    data: { page: null, sections: [], message: "Homepage not published" },
  } as never);
  vi.mocked(resolveActiveCampaigns).mockResolvedValue([]);
}

describe("getHomepagePayload", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns fixture payload when fixtures are allowed", async () => {
    const data = await getHomepagePayload({ allowFixtures: true });
    expect(data.source).toBe("fixture");
    expect(data.categories.length).toBeGreaterThan(0);
    expect(data.categories.length).toBeLessThanOrEqual(5);
    expect(data.featuredProducts.length).toBeGreaterThan(0);
    expect(data.trendingProducts.length).toBeGreaterThan(0);
    expect(data.newArrivals.products.length).toBeGreaterThan(0);
    expect(data.brands.length).toBeGreaterThan(0);
    expect(data.journalArticles.length).toBeGreaterThan(0);
    expect(data.testimonials.length).toBeGreaterThan(0);
    expect(data.promoBanners.length).toBeGreaterThan(0);
  });

  it("does not invent ratings or in-stock claims in fixtures", () => {
    for (const product of allFixtureProducts) {
      expect(product.rating).toBeUndefined();
      expect(product.reviewCount).toBeUndefined();
      expect(product.availability).toBe("unknown");
    }
  });

  it("campaign fixtures omit fabricated discount/countdown fields", () => {
    for (const campaign of homepageFixture.campaigns) {
      expect(campaign).not.toHaveProperty("percentOff");
      expect(campaign).not.toHaveProperty("endsAt");
      expect(campaign).not.toHaveProperty("countdown");
    }
  });

  it("testimonials omit fabricated star ratings", () => {
    for (const t of homepageFixture.testimonials) {
      expect(t).not.toHaveProperty("rating");
      expect(t).not.toHaveProperty("stars");
    }
  });

  it("uses catalog collections and does not invent best sellers when fixtures are off", async () => {
    vi.mocked(searchProducts).mockImplementation(async (query) => ({
      source: "api",
      items: query.featured
        ? [
            {
              id: "live-1",
              slug: "live-acoustic",
              title: "Live Acoustic",
              brandId: "b1",
              categoryId: "c1",
              price: { amount: 1000, currency: "BDT" },
              imageUrl: "/placeholders/product.svg",
              imageAlt: "Live Acoustic",
              availability: "in_stock",
              dataSource: "api",
              variants: [],
              attributes: [],
              badges: [],
              createdAt: "2026-01-01",
            },
          ]
        : [],
      total: query.featured ? 1 : 0,
      page: 1,
      pageSize: 8,
      pageCount: query.featured ? 1 : 0,
      facets: [],
      query,
    }));
    vi.mocked(listBrands).mockResolvedValue([
      { id: "b1", slug: "studio", name: "Studio", productCount: 2, attributeSchema: [] } as never,
    ]);
    vi.mocked(listCategories).mockResolvedValue([
      { id: "c1", slug: "audio", title: "Audio", attributeSchema: [] },
    ]);
    vi.mocked(liveCmsArticles).mockResolvedValue({ data: [] } as never);
    vi.mocked(liveHomepage).mockResolvedValue({
      data: { page: null, sections: [] },
    } as never);

    const data = await getHomepagePayload({ allowFixtures: false });
    expect(data.source).toBe("api");
    expect(data.featuredProducts.map((p) => p.title)).toEqual(["Live Acoustic"]);
    expect(data.featuredProducts[0]?.brand).toBe("Studio");
    expect(data.trendingProducts).toEqual([]);
    expect(data.aiProducts).toEqual([]);
    expect(data.testimonials).toEqual([]);
    expect(data.campaigns).toEqual([]);
    expect(data.vaultDeals).toBeNull();
    expect(data.newArrivals.products).toEqual([]);
    expect(data.hero.title).not.toBe(homepageFixture.hero.title);
    expect(data.promoTeaser.message).not.toBe(homepageFixture.promoTeaser.message);
    expect(homepageFixture.featuredProducts.map((p) => p.title)).not.toContain("Live Acoustic");
  });

  it("maps published CMS sections into HomePageView payload and ignores draft-only empty CMS", async () => {
    mockEmptyCatalog();
    vi.mocked(liveHomepage).mockResolvedValue({
      data: {
        page: { id: 1, slug: "home", status: "published", title: "Home" },
        sections: [
          {
            key: "s01",
            type: "announcement_bar",
            sort_order: 0,
            is_enabled: true,
            content: { message: "CMS welcome", cta: { label: "AI", href: "/ai" } },
          },
          {
            key: "s02",
            type: "hero_slider",
            sort_order: 1,
            is_enabled: true,
            content: {
              eyebrow: "CMS Eyebrow",
              headline: "CMS Title. CMS Emphasis.",
              subheadline: "From published snapshot",
              cta: { label: "Shop CMS", href: "/shop" },
            },
          },
          {
            key: "hidden",
            type: "promo_banner",
            sort_order: 2,
            is_enabled: false,
            content: {
              items: [{ id: "x", title: "Hidden draft banner", href: "/deals", layout: "dominant" }],
            },
          },
          {
            key: "s06",
            type: "promo_banner",
            sort_order: 3,
            is_enabled: true,
            content: {
              items: [
                {
                  id: "d",
                  title: "CMS Promo",
                  href: "javascript:alert(1)",
                  layout: "dominant",
                  ctaLabel: "Go",
                },
              ],
            },
          },
          {
            key: "s12",
            type: "trust_strip",
            sort_order: 4,
            is_enabled: true,
            content: { items: [{ title: "Verified catalog" }] },
          },
        ],
      },
    } as never);

    const data = await getHomepagePayload({ allowFixtures: false });
    expect(data.promoTeaser.message).toBe("CMS welcome");
    expect(data.hero.eyebrow).toBe("CMS Eyebrow");
    expect(data.hero.description).toBe("From published snapshot");
    expect(data.promoBanners.map((b) => b.title)).toEqual(["CMS Promo"]);
    expect(data.promoBanners[0]?.href).toBe("/deals");
    expect(data.trustPoints.map((t) => t.title)).toEqual(["Verified catalog"]);
    expect(data.promoBanners.find((b) => b.title === "Hidden draft banner")).toBeUndefined();
  });
});
