import { afterEach, describe, expect, it, vi } from "vitest";

const live = vi.hoisted(() => ({
  liveListCategories: vi.fn(),
  liveListBrands: vi.fn(),
  liveSearchProducts: vi.fn(),
}));

vi.mock("./live/catalog-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./live/catalog-api")>()),
  ...live,
}));

import { listBrands, listCategories, searchProducts } from "./catalog";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("SF-HARDEN-1 catalog isolation", () => {
  it("does not return fixture categories when live fails and fixtures are off", async () => {
    live.liveListCategories.mockRejectedValue(new Error("catalog_down"));
    await expect(listCategories({ allowFixtures: false })).rejects.toThrow("catalog_down");
  });

  it("searchProducts uses live API only when fixtures are off", async () => {
    live.liveSearchProducts.mockResolvedValue({
      source: "api",
      items: [],
      total: 0,
      page: 1,
      pageSize: 24,
      pageCount: 0,
      facets: [],
      query: { page: 1, pageSize: 24, brand: [], availability: [], sort: "newest" },
    });

    const result = await searchProducts(
      { page: 1, pageSize: 24, brand: [], availability: [], sort: "newest" },
      { allowFixtures: false },
    );
    expect(result.source).toBe("api");
    expect(live.liveSearchProducts).toHaveBeenCalled();
  });

  it("still serves fixtures when explicitly allowed for local/tests", async () => {
    const brands = await listBrands({ allowFixtures: true });
    expect(brands.length).toBeGreaterThan(0);
    expect(live.liveListBrands).not.toHaveBeenCalled();
  });
});
