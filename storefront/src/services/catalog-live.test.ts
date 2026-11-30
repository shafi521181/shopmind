import { afterEach, describe, expect, it, vi } from "vitest";

const live = vi.hoisted(() => ({
  liveSearchProducts: vi.fn(),
  liveListBrands: vi.fn(),
  liveGetBrandBySlug: vi.fn(),
}));
vi.mock("./live/catalog-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./live/catalog-api")>()),
  ...live,
}));

import { getBrandBySlug, listBrands, loadProductListing, searchProducts } from "./catalog";

const query = { sort: "relevance" as const, page: 1, pageSize: 12, brand: [], availability: [] };

afterEach(() => vi.clearAllMocks());

describe("live catalog reads without fixtures", () => {
  it("searchProducts surfaces API failures instead of returning fixture products", async () => {
    live.liveSearchProducts.mockRejectedValue(new Error("API down"));
    await expect(searchProducts(query, { allowFixtures: false })).rejects.toThrow("API down");
  });

  it("strict brand reads throw on failure and never consult fixtures", async () => {
    live.liveListBrands.mockRejectedValue(new Error("API down"));
    live.liveGetBrandBySlug.mockRejectedValue(new Error("API down"));
    await expect(listBrands({ strict: true, allowFixtures: false })).rejects.toThrow("API down");
    await expect(getBrandBySlug("studio", { strict: true, allowFixtures: false })).rejects.toThrow("API down");
  });

  it("loadProductListing clamps an out-of-range page and keeps the filtered facets", async () => {
    const facets = [{ key: "availability", label: "Availability", type: "availability" as const, options: [] }];
    live.liveSearchProducts
      .mockResolvedValueOnce({ items: [], page: 99, pageSize: 12, total: 13, pageCount: 2, facets, source: "api" })
      .mockResolvedValueOnce({ items: [], page: 2, pageSize: 12, total: 13, pageCount: 2, facets: [], source: "api" });

    vi.stubEnv("NEXT_PUBLIC_USE_CATALOG_FIXTURES", "false");
    const result = await loadProductListing({ ...query, page: 99 });
    vi.unstubAllEnvs();

    expect(live.liveSearchProducts).toHaveBeenCalledTimes(2);
    expect(live.liveSearchProducts.mock.calls[0]![2]).toEqual({ withFacets: true });
    expect(live.liveSearchProducts.mock.calls[1]![0]).toMatchObject({ page: 2 });
    expect(result).toMatchObject({ page: 2, total: 13, facets });
  });
});
