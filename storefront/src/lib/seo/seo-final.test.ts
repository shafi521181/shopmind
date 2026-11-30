import { describe, expect, it } from "vitest";
import { ROBOTS_DISALLOW, SITEMAP_STATIC_PATHS } from "@/lib/seo/indexing";
import { buildPublicMetadata, NOINDEX } from "@/lib/seo/metadata";
import {
  breadcrumbListJsonLd,
  organizationJsonLd,
  productJsonLd,
  schemaAvailability,
  websiteJsonLd,
} from "@/lib/seo/json-ld";
import {
  brandCanonicalPath,
  categoryCanonicalPath,
  listingCanonicalPath,
  productCanonicalPath,
} from "@/lib/seo/urls";
import type { Product } from "@/types/catalog";

const sampleProduct: Product = {
  id: "1",
  slug: "aurora-lamp",
  title: "Aurora Lamp",
  brandId: "2",
  categoryId: "3",
  brandName: "Atelier",
  imageUrl: "https://cdn.example/lamp.jpg",
  imageAlt: "Aurora Lamp on oak desk",
  price: { amount: 2499, currency: "BDT" },
  availability: "in_stock",
  attributes: [],
  variants: [{ id: "11", sku: "AL-1", label: "Default", price: { amount: 2499, currency: "BDT" }, availability: "in_stock" }],
  createdAt: "2026-01-01T00:00:00.000Z",
};

describe("SEO-FINAL urls & canonicals", () => {
  it("builds stable product/category/brand paths", () => {
    expect(productCanonicalPath("aurora-lamp")).toBe("/products/aurora-lamp");
    expect(categoryCanonicalPath("electronics")).toBe("/categories/electronics");
    expect(brandCanonicalPath("atelier")).toBe("/brands/atelier");
  });

  it("strips filter/sort/pagination query noise from listing canonicals", () => {
    expect(
      listingCanonicalPath("/categories/electronics", {
        sort: "price_asc",
        brand: ["x"],
        page: "2",
        q: "noise",
      }),
    ).toBe("/categories/electronics");
    expect(listingCanonicalPath("/shop?sort=newest")).toBe("/shop");
  });
});

describe("SEO-FINAL metadata", () => {
  it("emits title, description, canonical and Open Graph", () => {
    const meta = buildPublicMetadata({
      title: "Aurora Lamp",
      description: "Desk lighting for focused work.",
      canonical: "/products/aurora-lamp",
      image: "/media/lamp.jpg",
      imageAlt: "Aurora Lamp",
      type: "product",
    });
    expect(meta.title).toBe("Aurora Lamp");
    expect(meta.description).toContain("Desk lighting");
    expect(meta.alternates?.canonical).toContain("/products/aurora-lamp");
    expect(meta.openGraph?.title).toBe("Aurora Lamp");
    expect(meta.robots).toBeUndefined();
  });

  it("supports explicit noindex without inventing indexability", () => {
    const meta = buildPublicMetadata({
      title: "Private",
      noindex: true,
    });
    expect(meta.robots).toEqual(NOINDEX);
  });
});

describe("SEO-FINAL structured data", () => {
  it("maps availability only from trusted catalog statuses", () => {
    expect(schemaAvailability("in_stock")).toBe("https://schema.org/InStock");
    expect(schemaAvailability("low_stock")).toBe("https://schema.org/InStock");
    expect(schemaAvailability("out_of_stock")).toBe("https://schema.org/OutOfStock");
    expect(schemaAvailability("unknown")).toBeUndefined();
  });

  it("builds Product JSON-LD with price/currency and never fabricates reviews", () => {
    const ld = productJsonLd(sampleProduct, { brandName: "Atelier" });
    expect(ld["@type"]).toBe("Product");
    expect(ld.name).toBe("Aurora Lamp");
    const offers = ld.offers as Record<string, unknown>;
    expect(offers.priceCurrency).toBe("BDT");
    expect(offers.price).toBe("2499.00");
    expect(offers.availability).toBe("https://schema.org/InStock");
    expect(ld).not.toHaveProperty("aggregateRating");
    expect(ld).not.toHaveProperty("review");
  });

  it("omits availability when stock is unknown (no invention)", () => {
    const ld = productJsonLd({ ...sampleProduct, availability: "unknown" });
    const offers = ld.offers as Record<string, unknown>;
    expect(offers.availability).toBeUndefined();
  });

  it("builds Organization, WebSite and BreadcrumbList graphs", () => {
    expect(organizationJsonLd()["@type"]).toBe("Organization");
    expect(websiteJsonLd()["@type"]).toBe("WebSite");
    const crumbs = breadcrumbListJsonLd([
      { name: "Home", path: "/" },
      { name: "Shop", path: "/shop" },
    ]);
    expect(crumbs["@type"]).toBe("BreadcrumbList");
    expect((crumbs.itemListElement as unknown[]).length).toBe(2);
  });
});

describe("SEO-FINAL robots disallow private surfaces", () => {
  it("disallows cart, checkout, account, search, auth and wishlist", () => {
    const list = ROBOTS_DISALLOW as readonly string[];
    for (const path of ["/cart", "/checkout", "/account/", "/search", "/login", "/wishlist", "/compare"]) {
      expect(list.some((d) => d === path || d.startsWith(path))).toBe(true);
    }
    expect(list.includes("/shop")).toBe(false);
    expect(list.includes("/products/")).toBe(false);
  });

  it("sitemap static paths exclude private and transactional routes", () => {
    const staticSet = new Set(SITEMAP_STATIC_PATHS as readonly string[]);
    expect(staticSet.has("/")).toBe(true);
    expect(staticSet.has("/shop")).toBe(true);
    for (const banned of ["/cart", "/checkout", "/account", "/search", "/login", "/wishlist"]) {
      expect(staticSet.has(banned)).toBe(false);
    }
  });
});
