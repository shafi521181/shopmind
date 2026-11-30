import { describe, expect, it } from "vitest";
import { searchProducts, getCategoryBySlug } from "./catalog";

describe("searchProducts fixtures", () => {
  it("filters by category schema attributes", async () => {
    const result = await searchProducts(
      {
        category: "audio-tech",
        attributes: { anc: ["true"] },
        sort: "relevance",
        page: 1,
        pageSize: 8,
        brand: [],
        availability: [],
      },
      { allowFixtures: true },
    );

    expect(result.total).toBeGreaterThan(0);
    expect(
      result.items.every((p) =>
        p.attributes.some((a) => a.key === "anc" && a.value === "true"),
      ),
    ).toBe(true);
    expect(result.facets.some((f) => f.key === "attr.connectivity")).toBe(true);
  });

  it("sorts by price ascending", async () => {
    const result = await searchProducts(
      {
        sort: "price_asc",
        page: 1,
        pageSize: 20,
        brand: [],
        availability: [],
      },
      { allowFixtures: true },
    );

    const prices = result.items.map((i) => i.price.amount);
    const sorted = [...prices].sort((a, b) => a - b);
    expect(prices).toEqual(sorted);
  });

  it("paginates with stable totals", async () => {
    const page1 = await searchProducts(
      { sort: "newest", page: 1, pageSize: 5, brand: [], availability: [] },
      { allowFixtures: true },
    );
    const page2 = await searchProducts(
      { sort: "newest", page: 2, pageSize: 5, brand: [], availability: [] },
      { allowFixtures: true },
    );

    expect(page1.total).toBe(page2.total);
    expect(page1.items[0]?.id).not.toBe(page2.items[0]?.id);
  });
});

describe("searchProducts pagination scope", () => {
  const base = { sort: "relevance" as const, page: 1, pageSize: 12, brand: [], availability: [] };

  it("onSale keeps only products discounted below compare-at, with its own total", async () => {
    const all = await searchProducts(base, { allowFixtures: true });
    const deals = await searchProducts({ ...base, onSale: true }, { allowFixtures: true });

    expect(deals.total).toBeGreaterThan(0);
    expect(deals.total).toBeLessThan(all.total);
    expect(
      deals.items.every((p) =>
        p.variants.some((v) => v.compareAtPrice != null && v.compareAtPrice.amount > v.price.amount),
      ),
    ).toBe(true);
  });

  it("pages are disjoint and cover the scope exactly", async () => {
    const pageSize = 5;
    const first = await searchProducts({ ...base, pageSize }, { allowFixtures: true });
    const ids: string[] = [];
    for (let page = 1; page <= first.pageCount; page++) {
      const result = await searchProducts({ ...base, pageSize, page }, { allowFixtures: true });
      ids.push(...result.items.map((p) => p.id));
    }
    expect(ids).toHaveLength(first.total);
    expect(new Set(ids).size).toBe(first.total);
  });
});

describe("getCategoryBySlug", () => {
  it("returns schema-driven category", async () => {
    const category = await getCategoryBySlug("fashion-silks", {
      allowFixtures: true,
    });
    expect(category?.attributeSchema.some((f) => f.key === "fabric")).toBe(true);
  });
});
