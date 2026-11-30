import { afterEach, describe, expect, it, vi } from "vitest";
import { getContextRecommendations, getRelatedProducts } from "./catalog";
import type { Product } from "@/types/catalog";

vi.mock("@/services/live/catalog-api", async () => {
  const actual = await vi.importActual<typeof import("@/services/live/catalog-api")>(
    "@/services/live/catalog-api",
  );
  return {
    ...actual,
    liveGetProductRecommendations: vi.fn(async () => ({
      products: [
        {
          id: "10",
          slug: "ranked-a",
          title: "Ranked A",
          categoryId: "1",
          brandId: "1",
          price: { amount: 100, currency: "BDT" },
          availability: "in_stock",
          imageUrl: "/placeholders/product.svg",
          imageAlt: "Ranked A",
          gallery: [],
          attributes: [],
          variants: [],
          dataSource: "api",
          createdAt: new Date().toISOString(),
        },
      ],
      strategy: "contextual",
      personalized: false,
      confidence_is_calibrated: false,
    })),
    liveGetContextRecommendations: vi.fn(async () => ({
      products: [
        {
          id: "20",
          slug: "home-pop",
          title: "Home Pop",
          categoryId: "1",
          brandId: "1",
          price: { amount: 200, currency: "BDT" },
          availability: "in_stock",
          imageUrl: "/placeholders/product.svg",
          imageAlt: "Home Pop",
          gallery: [],
          attributes: [],
          variants: [],
          dataSource: "api",
          createdAt: new Date().toISOString(),
        },
      ],
      strategy: "home_popularity",
      personalized: false,
      confidence_is_calibrated: false,
    })),
  };
});

afterEach(() => {
  vi.unstubAllEnvs();
});

const seed: Product = {
  id: "1",
  slug: "seed",
  title: "Seed",
  categoryId: "1",
  brandId: "1",
  price: { amount: 50, currency: "BDT" },
  availability: "in_stock",
  imageUrl: "/placeholders/product.svg",
  imageAlt: "Seed",
  gallery: [],
  attributes: [],
  variants: [],
  dataSource: "api",
  createdAt: new Date().toISOString(),
  relatedProductIds: ["99"],
};

describe("REC-FINAL catalog recommendations", () => {
  it("prefers live deterministic PDP ranking when fixtures are off", async () => {
    vi.stubEnv("NEXT_PUBLIC_USE_CATALOG_FIXTURES", "0");
    const rows = await getRelatedProducts(seed, { allowFixtures: false, limit: 4 });
    expect(rows.map((p) => p.slug)).toEqual(["ranked-a"]);
  });

  it("loads context recommendations from catalog API", async () => {
    vi.stubEnv("NEXT_PUBLIC_USE_CATALOG_FIXTURES", "0");
    const rows = await getContextRecommendations({
      context: "home",
      limit: 4,
      allowFixtures: false,
    });
    expect(rows[0]?.slug).toBe("home-pop");
  });
});
