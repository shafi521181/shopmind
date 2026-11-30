import { describe, expect, it } from "vitest";
import {
  PRODUCT_PAGE_SIZE,
  buildPageHref,
  clampPage,
  getNextPageCount,
  getPageItems,
  getProgressPercent,
  getTotalPages,
  mergeUniqueById,
  parsePageParam,
  shouldShowPagination,
  toPageResult,
} from "./pagination-utils";

describe("page math at 12 per page", () => {
  it.each([
    [0, 0, false],
    [8, 1, false],
    [12, 1, false],
    [13, 2, true],
    [24, 2, true],
    [25, 3, true],
    [128, 11, true],
  ])("total %i → %i pages, visible=%s", (total, pages, visible) => {
    expect(getTotalPages(total, PRODUCT_PAGE_SIZE)).toBe(pages);
    expect(shouldShowPagination(total, PRODUCT_PAGE_SIZE)).toBe(visible);
  });

  it("counts the final partial page for Load More labels", () => {
    expect(getNextPageCount(1, 12, 13)).toBe(1);
    expect(getNextPageCount(2, 12, 25)).toBe(1);
    expect(getNextPageCount(1, 12, 128)).toBe(12);
    expect(getNextPageCount(10, 12, 128)).toBe(8);
    expect(getNextPageCount(11, 12, 128)).toBe(0);
  });

  it("derives progress from displayed vs real total", () => {
    expect(getProgressPercent(12, 128)).toBeCloseTo(9.375);
    expect(getProgressPercent(24, 25)).toBe(96);
    expect(getProgressPercent(5, 0)).toBe(0);
    expect(getProgressPercent(200, 128)).toBe(100);
  });

  it("clamps pages into range", () => {
    expect(clampPage(0, 11)).toBe(1);
    expect(clampPage(99, 11)).toBe(11);
    expect(clampPage(3, 0)).toBe(1);
    expect(clampPage(Number.NaN, 4)).toBe(1);
  });
});

describe("getPageItems", () => {
  it("lists every page when there are few", () => {
    expect(getPageItems(1, 1)).toEqual([1]);
    expect(getPageItems(2, 3)).toEqual([1, 2, 3]);
    expect(getPageItems(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(getPageItems(1, 0)).toEqual([]);
  });

  it("compacts the start: 1 2 3 … 11", () => {
    expect(getPageItems(1, 11)).toEqual([1, 2, 3, "ellipsis-start", 11]);
  });

  it("compacts both sides in the middle: 1 … 4 5 6 … 11", () => {
    expect(getPageItems(5, 11)).toEqual([1, "ellipsis-start", 4, 5, 6, "ellipsis-end", 11]);
  });

  it("compacts the end: 1 … 9 10 11", () => {
    expect(getPageItems(11, 11)).toEqual([1, "ellipsis-start", 9, 10, 11]);
  });

  it("shows a lone hidden page instead of an ellipsis", () => {
    expect(getPageItems(4, 11)).toEqual([1, 2, 3, 4, 5, "ellipsis-start", 11]);
  });
});

describe("URL helpers", () => {
  it("preserves filters and sort, and drops page=1", () => {
    expect(buildPageHref("/shop", "brand=a&brand=b&sort=price_asc&page=4", 2)).toBe(
      "/shop?brand=a&brand=b&sort=price_asc&page=2",
    );
    expect(buildPageHref("/shop", "sort=newest&page=3", 1)).toBe("/shop?sort=newest");
    expect(buildPageHref("/shop", "", 1)).toBe("/shop");
  });

  it("parses page params defensively", () => {
    expect(parsePageParam("3")).toBe(3);
    expect(parsePageParam("0")).toBe(1);
    expect(parsePageParam("-2")).toBe(1);
    expect(parsePageParam("2.5")).toBe(1);
    expect(parsePageParam("abc")).toBe(1);
    expect(parsePageParam(null)).toBe(1);
  });
});

describe("mergeUniqueById", () => {
  it("appends only unseen ids, keeping order", () => {
    const merged = mergeUniqueById(
      [{ id: "a" }, { id: "b" }],
      [{ id: "b" }, { id: "c" }, { id: "c" }],
      (x) => x.id,
    );
    expect(merged.map((x) => x.id)).toEqual(["a", "b", "c"]);
  });
});

describe("toPageResult (Laravel adapter)", () => {
  it("reads paginator meta", () => {
    const result = toPageResult(
      { data: [{ id: 1 }, { id: 2 }], meta: { current_page: 2, per_page: 12, total: 25, last_page: 3 } },
      { page: 1, pageSize: 12 },
    );
    expect(result).toEqual({ items: [{ id: 1 }, { id: 2 }], page: 2, pageSize: 12, total: 25, totalPages: 3 });
  });

  it("falls back when meta is missing", () => {
    const result = toPageResult({ data: [{ id: 1 }] }, { page: 1, pageSize: 12 });
    expect(result.total).toBe(1);
    expect(result.totalPages).toBe(1);
  });
});
