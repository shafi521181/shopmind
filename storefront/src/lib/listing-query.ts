import { PRODUCT_PAGE_SIZE } from "@/lib/pagination-utils";
import type {
  AvailabilityStatus,
  ListingQuery,
  ListingSort,
} from "@/types/catalog";

const DEFAULT_PAGE_SIZE = PRODUCT_PAGE_SIZE;
const ALLOWED_SORT: ListingSort[] = [
  "relevance",
  "price_asc",
  "price_desc",
  "newest",
  "best_selling",
];
const ALLOWED_AVAILABILITY: AvailabilityStatus[] = [
  "in_stock",
  "low_stock",
  "out_of_stock",
  "unknown",
];

function first(
  value: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

function many(value: string | string[] | undefined): string[] {
  if (!value) return [];
  const raw = Array.isArray(value) ? value : value.split(",");
  return raw.map((v) => v.trim()).filter(Boolean);
}

function num(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

/** Parse Next.js searchParams into a stable ListingQuery. */
export function parseListingQuery(
  params: Record<string, string | string[] | undefined>,
  defaults?: Partial<ListingQuery>,
): ListingQuery {
  const sortRaw = first(params.sort) as ListingSort | undefined;
  const sort = sortRaw && ALLOWED_SORT.includes(sortRaw) ? sortRaw : "relevance";
  const page = Math.max(1, num(first(params.page)) ?? 1);
  const pageSize = Math.min(
    48,
    Math.max(1, num(first(params.pageSize)) ?? DEFAULT_PAGE_SIZE),
  );

  const attributes: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(params)) {
    if (!key.startsWith("attr.")) continue;
    const attrKey = key.slice(5);
    const values = many(value);
    if (attrKey && values.length) attributes[attrKey] = values;
  }

  const availability = many(params.availability).filter((v): v is AvailabilityStatus =>
    ALLOWED_AVAILABILITY.includes(v as AvailabilityStatus),
  );

  const brandsFromUrl = many(params.brand);

  return {
    q: first(params.q)?.trim() || undefined,
    category: defaults?.category ?? (first(params.category)?.trim() || undefined),
    brand: brandsFromUrl.length ? brandsFromUrl : (defaults?.brand ?? []),
    availability,
    minPrice: num(first(params.minPrice)),
    maxPrice: num(first(params.maxPrice)),
    attributes: Object.keys(attributes).length ? attributes : undefined,
    onSale: defaults?.onSale,
    sort,
    page,
    pageSize,
  };
}

/** Serialize ListingQuery to URLSearchParams without dropping unrelated keys unexpectedly. */
export function listingQueryToSearchParams(
  query: ListingQuery,
  options?: { omitCategory?: boolean; omitBrandSingle?: string },
): URLSearchParams {
  const sp = new URLSearchParams();
  if (query.q) sp.set("q", query.q);
  if (query.category && !options?.omitCategory) sp.set("category", query.category);
  for (const brand of query.brand ?? []) {
    if (options?.omitBrandSingle && brand === options.omitBrandSingle) continue;
    sp.append("brand", brand);
  }
  for (const a of query.availability ?? []) sp.append("availability", a);
  if (query.minPrice != null) sp.set("minPrice", String(query.minPrice));
  if (query.maxPrice != null) sp.set("maxPrice", String(query.maxPrice));
  if (query.attributes) {
    for (const [key, values] of Object.entries(query.attributes)) {
      for (const value of values) sp.append(`attr.${key}`, value);
    }
  }
  if (query.sort !== "relevance") sp.set("sort", query.sort);
  if (query.page > 1) sp.set("page", String(query.page));
  if (query.pageSize !== DEFAULT_PAGE_SIZE) sp.set("pageSize", String(query.pageSize));
  return sp;
}

export function listingHref(
  pathname: string,
  query: ListingQuery,
  options?: { omitCategory?: boolean; omitBrandSingle?: string },
): string {
  const sp = listingQueryToSearchParams(query, options);
  const qs = sp.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

export function withListingPatch(
  current: ListingQuery,
  patch: Partial<ListingQuery> & { resetPage?: boolean },
): ListingQuery {
  const { resetPage = true, ...rest } = patch;
  return {
    ...current,
    ...rest,
    page: resetPage && rest.page == null ? 1 : (rest.page ?? current.page),
  };
}

export { DEFAULT_PAGE_SIZE };
