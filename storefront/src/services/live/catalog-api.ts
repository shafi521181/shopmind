import { apiClient, type ApiData } from "@/lib/api-client";
import {
  mapBrand,
  mapCategory,
  mapFacets,
  mapProductCard,
  mapProductDetail,
} from "@/lib/mappers/catalog";
import { unwrapList, unwrapPaginationMeta } from "@/lib/pagination";
import type {
  Brand,
  Category,
  FilterFacet,
  ListingQuery,
  PaginatedProductResponse,
  Product,
} from "@/types/catalog";
import type {
  BrandContract,
  CatalogFacetsContract,
  ProductCardContract,
  ProductDetailContract,
} from "@/types/contracts";

/** Filter dimensions shared by `/catalog/products` and `/catalog/facets`. */
function filterParams(query: ListingQuery): URLSearchParams {
  const qs = new URLSearchParams();
  if (query.q) qs.set("q", query.q);
  if (query.category) qs.set("category", query.category);
  if (query.brand?.length) qs.set("brand", query.brand.join(","));
  const availability = (query.availability ?? []).filter((a) => a !== "unknown");
  if (availability.length) qs.set("availability", availability.join(","));
  // Storefront Money is in major units; the API filters on *_amount_minor.
  if (query.minPrice != null) qs.set("min_price", String(Math.round(query.minPrice * 100)));
  if (query.maxPrice != null) qs.set("max_price", String(Math.round(query.maxPrice * 100)));
  if (query.featured === true) qs.set("featured", "1");
  if (query.onSale === true) qs.set("on_sale", "1");
  for (const [code, values] of Object.entries(query.attributes ?? {})) {
    for (const value of values) qs.append(`attribute[${code}][]`, value);
  }
  return qs;
}

function listingParams(query: ListingQuery): string {
  const qs = filterParams(query);
  qs.set("page", String(query.page || 1));
  qs.set("per_page", String(query.pageSize || 24));
  if (query.sort) {
    const sort =
      query.sort === "relevance"
        ? query.q
          ? "relevance"
          : "newest"
        : query.sort === "best_selling"
          ? "featured"
          : query.sort;
    qs.set("sort", sort);
  }
  return qs.toString();
}

export async function liveListCategories(params?: {
  homepage?: boolean;
}): Promise<Category[]> {
  const qs = params?.homepage ? "?homepage=1" : "";
  const res = await apiClient<ApiData<unknown>>({ path: `/catalog/categories${qs}` });
  return unwrapList<{
    id: number;
    slug: string;
    name: string;
    description?: string | null;
    parent_id?: number | null;
    image_path?: string | null;
    show_on_homepage?: boolean;
    sort_order?: number;
  }>(res).map(mapCategory);
}

export async function liveListBrands(): Promise<Brand[]> {
  const res = await apiClient<ApiData<unknown>>({ path: "/catalog/brands?per_page=100" });
  return unwrapList<BrandContract>(res).map(mapBrand);
}

/** `null` only for a real 404; any other failure throws. */
export async function liveGetBrandBySlug(slug: string): Promise<Brand | null> {
  try {
    const res = await apiClient<ApiData<BrandContract>>({
      path: `/catalog/brands/${encodeURIComponent(slug)}`,
    });
    return mapBrand(res.data);
  } catch (error) {
    if ((error as { status?: number }).status === 404) return null;
    throw error;
  }
}

export async function liveListFacets(query: ListingQuery, signal?: AbortSignal): Promise<FilterFacet[]> {
  const qs = filterParams(query).toString();
  const res = await apiClient<ApiData<CatalogFacetsContract>>({
    path: `/catalog/facets${qs ? `?${qs}` : ""}`,
    signal,
  });
  return mapFacets(res.data ?? {});
}

export async function liveSearchProducts(
  query: ListingQuery,
  signal?: AbortSignal,
  options?: { withFacets?: boolean },
): Promise<PaginatedProductResponse> {
  const [res, facets] = await Promise.all([
    apiClient<ApiData<unknown>>({ path: `/catalog/products?${listingParams(query)}`, signal }),
    options?.withFacets ? liveListFacets(query, signal) : Promise.resolve<FilterFacet[]>([]),
  ]);
  const items = unwrapList<ProductCardContract>(res).map(mapProductCard);
  const meta = unwrapPaginationMeta(res);
  const total = meta.total ?? items.length;
  const pageSize = meta.per_page ?? query.pageSize;
  const page = meta.current_page ?? query.page;
  const pageCount = meta.last_page ?? Math.max(1, Math.ceil(total / pageSize) || 1);

  return {
    source: "api",
    items,
    total,
    page,
    pageSize,
    pageCount: total === 0 ? 0 : pageCount,
    facets,
    query,
  };
}

export async function liveGetProductBySlug(slug: string): Promise<Product | null> {
  const res = await apiClient<ApiData<ProductDetailContract>>({
    path: `/catalog/products/${encodeURIComponent(slug)}`,
    cache: "no-store",
  });
  return mapProductDetail(res.data);
}

export async function liveGetProductById(id: string): Promise<Product | null> {
  // Public catalog is slug-first; attempt search by id via listing q is unreliable.
  // Prefer slug routes; id lookup only when numeric id appears in listing cards already mapped.
  const listing = await liveSearchProducts({
    page: 1,
    pageSize: 50,
    q: id,
    sort: "relevance",
  });
  return listing.items.find((p) => p.id === id) ?? null;
}

export type CatalogRecommendationResult = {
  products: Product[];
  strategy: string;
  personalized: boolean;
  confidence_is_calibrated: boolean;
  note?: string;
};

/** Deterministic catalog recommendations — no paid AI / embeddings. */
export async function liveGetProductRecommendations(
  slug: string,
  limit = 8,
): Promise<CatalogRecommendationResult> {
  const qs = new URLSearchParams({ limit: String(limit) });
  const res = await apiClient<
    ApiData<{
      products?: ProductCardContract[];
      strategy?: string;
      personalized?: boolean;
      confidence_is_calibrated?: boolean;
      note?: string;
    }>
  >({
    path: `/catalog/products/${encodeURIComponent(slug)}/recommendations?${qs}`,
    cache: "no-store",
  });
  const rows = res.data?.products ?? [];
  return {
    products: rows.map(mapProductCard),
    strategy: res.data?.strategy ?? "contextual",
    personalized: Boolean(res.data?.personalized),
    confidence_is_calibrated: Boolean(res.data?.confidence_is_calibrated),
    note: res.data?.note,
  };
}

export async function liveGetContextRecommendations(options?: {
  context?: string;
  limit?: number;
}): Promise<CatalogRecommendationResult> {
  const qs = new URLSearchParams();
  qs.set("context", options?.context ?? "home");
  qs.set("limit", String(options?.limit ?? 8));
  const res = await apiClient<
    ApiData<{
      products?: ProductCardContract[];
      strategy?: string;
      personalized?: boolean;
      confidence_is_calibrated?: boolean;
      note?: string;
    }>
  >({
    path: `/catalog/recommendations?${qs}`,
    cache: "no-store",
  });
  const rows = res.data?.products ?? [];
  return {
    products: rows.map(mapProductCard),
    strategy: res.data?.strategy ?? "popularity",
    personalized: Boolean(res.data?.personalized),
    confidence_is_calibrated: Boolean(res.data?.confidence_is_calibrated),
    note: res.data?.note,
  };
}
