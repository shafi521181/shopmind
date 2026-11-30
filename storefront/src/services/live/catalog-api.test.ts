import { afterEach, describe, expect, it, vi } from "vitest";

const apiClient = vi.fn();
vi.mock("@/lib/api-client", () => ({ apiClient: (...args: unknown[]) => apiClient(...args) }));

import { liveSearchProducts } from "./catalog-api";

afterEach(() => apiClient.mockReset());

describe("liveSearchProducts", () => {
  it("sends page, per_page, filters (prices in minor units) and the abort signal", async () => {
    apiClient.mockResolvedValue({
      data: [],
      meta: { current_page: 2, per_page: 12, total: 25, last_page: 3 },
    });
    const controller = new AbortController();

    const result = await liveSearchProducts(
      {
        q: "silk",
        category: "fashion",
        brand: ["alpha", "beta"],
        availability: [],
        minPrice: 5000,
        maxPrice: 20000,
        onSale: true,
        sort: "price_asc",
        page: 2,
        pageSize: 12,
      },
      controller.signal,
    );

    const request = apiClient.mock.calls[0]![0] as { path: string; signal?: AbortSignal };
    const params = new URL(request.path, "http://x").searchParams;
    expect(params.get("page")).toBe("2");
    expect(params.get("per_page")).toBe("12");
    expect(params.get("brand")).toBe("alpha,beta");
    expect(params.get("min_price")).toBe("500000");
    expect(params.get("max_price")).toBe("2000000");
    expect(params.get("on_sale")).toBe("1");
    expect(request.signal).toBe(controller.signal);
    expect(result).toMatchObject({ page: 2, pageSize: 12, total: 25, pageCount: 3 });
  });

  it("sends stock status and attribute filters, skipping the client-only `unknown` status", async () => {
    apiClient.mockResolvedValue({ data: [], meta: { current_page: 1, per_page: 12, total: 0, last_page: 1 } });

    await liveSearchProducts({
      brand: [],
      availability: ["in_stock", "unknown", "low_stock"],
      attributes: { color: ["black", "red"] },
      sort: "relevance",
      page: 1,
      pageSize: 12,
    });

    const params = new URL((apiClient.mock.calls[0]![0] as { path: string }).path, "http://x").searchParams;
    expect(params.get("availability")).toBe("in_stock,low_stock");
    expect(params.get("sort")).toBe("newest");
    expect(params.getAll("attribute[color][]")).toEqual(["black", "red"]);
  });

  it("fetches facets for the same filters when requested", async () => {
    apiClient.mockImplementation(async ({ path }: { path: string }) =>
      path.startsWith("/catalog/facets")
        ? { data: { availability: [{ value: "in_stock", count: 4 }] } }
        : { data: [], meta: { current_page: 1, per_page: 12, total: 4, last_page: 1 } },
    );

    const result = await liveSearchProducts(
      { q: "silk", brand: [], availability: [], sort: "relevance", page: 1, pageSize: 12 },
      undefined,
      { withFacets: true },
    );

    const facetCall = apiClient.mock.calls.map((c) => (c[0] as { path: string }).path).find((p) => p.startsWith("/catalog/facets"));
    const productCall = apiClient.mock.calls.map((c) => (c[0] as { path: string }).path).find((p) => p.startsWith("/catalog/products"));
    expect(new URL(facetCall!, "http://x").searchParams.get("q")).toBe("silk");
    expect(new URL(productCall!, "http://x").searchParams.get("sort")).toBe("relevance");
    expect(result.facets).toEqual([
      { key: "availability", label: "Availability", type: "availability", options: [{ value: "in_stock", label: "In stock", count: 4 }] },
    ]);
  });
});
