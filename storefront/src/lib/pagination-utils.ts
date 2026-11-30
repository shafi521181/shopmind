import { unwrapList, unwrapPaginationMeta } from "@/lib/pagination";

export const PRODUCT_PAGE_SIZE = 12;

/** One server page, normalised from any listing contract. */
export type PageResult<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type PageItem = number | "ellipsis-start" | "ellipsis-end";

export function getTotalPages(total: number, pageSize: number): number {
  if (!Number.isFinite(total) || total <= 0 || pageSize <= 0) return 0;
  return Math.ceil(total / pageSize);
}

export function clampPage(page: number, totalPages: number): number {
  if (!Number.isFinite(page) || page < 1) return 1;
  if (totalPages < 1) return 1;
  return Math.min(Math.floor(page), totalPages);
}

export function shouldShowPagination(total: number, pageSize: number): boolean {
  return total > pageSize;
}

/**
 * Page numbers with a compact ellipsis layout, e.g. `1 2 3 … 11`, `1 … 4 5 6 … 11`, `1 … 9 10 11`.
 * A single hidden page is shown instead of an ellipsis, so the control never hides exactly one number.
 */
export function getPageItems(currentPage: number, totalPages: number, maxUncompacted = 7): PageItem[] {
  if (totalPages <= 0) return [];
  const current = clampPage(currentPage, totalPages);
  if (totalPages <= maxUncompacted) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages = new Set<number>([1, totalPages, current - 1, current, current + 1]);
  if (current <= 2) [2, 3].forEach((p) => pages.add(p));
  if (current >= totalPages - 1) [totalPages - 2, totalPages - 1].forEach((p) => pages.add(p));

  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const items: PageItem[] = [];
  sorted.forEach((page, index) => {
    const previous = sorted[index - 1];
    if (previous != null && page - previous === 2) items.push(previous + 1);
    else if (previous != null && page - previous > 2) {
      items.push(items.includes("ellipsis-start") ? "ellipsis-end" : "ellipsis-start");
    }
    items.push(page);
  });
  return items;
}

export function getProgressPercent(displayed: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, (displayed / total) * 100));
}

/** Items on the page after `highestLoadedPage`, for labels such as "Load Next 12 Pieces". */
export function getNextPageCount(highestLoadedPage: number, pageSize: number, total: number): number {
  return Math.max(0, Math.min(pageSize, total - highestLoadedPage * pageSize));
}

export function mergeUniqueById<T>(existing: T[], incoming: T[], getId: (item: T) => string): T[] {
  const seen = new Set(existing.map(getId));
  const merged = [...existing];
  for (const item of incoming) {
    const id = getId(item);
    if (seen.has(id)) continue;
    seen.add(id);
    merged.push(item);
  }
  return merged;
}

export function parsePageParam(value: string | null | undefined): number {
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 ? page : 1;
}

/** Same URL with `page` set (omitted for page 1); every other query parameter is preserved. */
export function buildPageHref(
  pathname: string,
  search: string | URLSearchParams,
  page: number,
  pageParam = "page",
): string {
  const params = new URLSearchParams(search);
  if (page > 1) params.set(pageParam, String(page));
  else params.delete(pageParam);
  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

/**
 * Normalises a Laravel paginator payload (resource collection `{ data, meta }` or
 * `ApiResponse::data($paginator)`) into a `PageResult`.
 */
export function toPageResult<T>(
  payload: unknown,
  fallback: { page: number; pageSize: number },
  map: (row: unknown) => T = (row) => row as T,
): PageResult<T> {
  const items = unwrapList<unknown>(payload).map(map);
  const meta = unwrapPaginationMeta(payload);
  const pageSize = meta.per_page ?? fallback.pageSize;
  const total = meta.total ?? items.length;
  return {
    items,
    page: meta.current_page ?? fallback.page,
    pageSize,
    total,
    totalPages: meta.last_page ?? getTotalPages(total, pageSize),
  };
}
