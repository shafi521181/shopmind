import { describe, expect, it } from "vitest";
import { mapFacets } from "@/lib/mappers/catalog";

describe("CAT-CLEAN-1 facet mapping", () => {
  it("maps backend facet contracts to storefront filter keys", () => {
    const facets = mapFacets({
      categories: [{ slug: "audio", name: "Audio", count: 3 }],
      brands: [{ slug: "sony", name: "Sony", count: 2 }],
      availability: [{ value: "in_stock", count: 4 }],
      price: { min_minor: 10000, max_minor: 500000, currency_code: "BDT" },
      attributes: [
        {
          code: "color",
          name: "Color",
          options: [{ value: "black", label: "Black", count: 1 }],
        },
      ],
    });

    expect(facets.map((f) => f.key)).toEqual([
      "category",
      "brand",
      "availability",
      "price",
      "attr.color",
    ]);
    expect(facets.find((f) => f.key === "price")).toMatchObject({
      type: "range",
      min: 100,
      max: 5000,
    });
    expect(facets.find((f) => f.key === "category")?.options?.[0]).toMatchObject({
      value: "audio",
      count: 3,
    });
  });
});
