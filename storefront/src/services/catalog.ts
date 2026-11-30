import {
  fixtureBrands,
  fixtureCategories,
  fixtureProducts,
} from "@/data/fixtures/catalog";
import { ApiError } from "@/lib/api-client";
import { shouldUseFixtures, withLiveFallback } from "@/lib/integration-mode";
import type { PageResult } from "@/lib/pagination-utils";
import {
  liveGetBrandBySlug,
  liveGetContextRecommendations,
  liveGetProductById,
  liveGetProductBySlug,
  liveGetProductRecommendations,
  liveListBrands,
  liveListCategories,
  liveSearchProducts,
} from "@/services/live/catalog-api";
import type {
  Brand,
  Category,
  FilterFacet,
  ListingQuery,
  PaginatedProductResponse,
  Product,
} from "@/types/catalog";

function fixturesAllowed(explicit?: boolean): boolean {
  return shouldUseFixtures(process.env.NEXT_PUBLIC_USE_CATALOG_FIXTURES, explicit);
}

/**
 * `strict` (product listing pages): fixtures only when explicitly enabled, and a live
 * failure throws so the page can show an error state instead of silently swapping data.
 */
type CatalogReadOptions = { allowFixtures?: boolean; strict?: boolean };

export async function listCategories(options?: CatalogReadOptions & {
  homepage?: boolean;
}): Promise<Category[]> {
  const preferFixtures = fixturesAllowed(options?.allowFixtures);
  if (!preferFixtures) {
    return liveListCategories({ homepage: options?.homepage });
  }
  const { value } = await withLiveFallback(
    () => liveListCategories({ homepage: options?.homepage }),
    async () =>
      options?.homepage
        ? fixtureCategories.filter((c) => !c.parentId).slice(0, 5)
        : fixtureCategories,
    { preferFixtures },
  );
  return value;
}

export async function getCategoryBySlug(
  slug: string,
  options?: CatalogReadOptions,
): Promise<Category | null> {
  const all = await listCategories(options);
  return all.find((c) => c.slug === slug) ?? null;
}

export async function listBrands(options?: CatalogReadOptions): Promise<Brand[]> {
  const preferFixtures = fixturesAllowed(options?.allowFixtures);
  if (!preferFixtures) return liveListBrands();
  const { value } = await withLiveFallback(
    () => liveListBrands(),
    async () => fixtureBrands,
    { preferFixtures },
  );
  return value;
}

export async function getBrandBySlug(
  slug: string,
  options?: CatalogReadOptions,
): Promise<Brand | null> {
  if (!fixturesAllowed(options?.allowFixtures)) return liveGetBrandBySlug(slug);
  const all = await listBrands(options);
  return all.find((b) => b.slug === slug) ?? null;
}

function matchesQuery(product: Product, query: ListingQuery, brands: Brand[], categories: Category[]): boolean {
  if (query.category) {
    const cat = categories.find((c) => c.slug === query.category);
    if (!cat || product.categoryId !== cat.id) return false;
  }

  if (query.brand?.length) {
    const brand = brands.find((b) => b.id === product.brandId);
    if (!brand || !query.brand.includes(brand.slug)) return false;
  }

  if (query.availability?.length) {
    if (!query.availability.includes(product.availability)) return false;
  }

  if (query.onSale) {
    const onSale = product.variants.some(
      (v) => v.availability !== "out_of_stock" && v.compareAtPrice != null && v.compareAtPrice.amount > v.price.amount,
    );
    if (!onSale) return false;
  }

  if (query.minPrice != null && product.price.amount < query.minPrice) return false;
  if (query.maxPrice != null && product.price.amount > query.maxPrice) return false;

  if (query.attributes) {
    for (const [key, values] of Object.entries(query.attributes)) {
      if (!values.length) continue;
      const attr = product.attributes.find((a) => a.key === key);
      if (!attr || !values.includes(attr.value)) return false;
    }
  }

  if (query.q) {
    const tokens = query.q
      .toLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .map((t) => t.trim())
      .filter((t) => t.length > 1);
    const brand = brands.find((b) => b.id === product.brandId);
    const hay = `${product.title} ${brand?.name ?? ""} ${product.attributes
      .map((a) => a.value)
      .join(" ")}`.toLowerCase();
    if (tokens.length) {
      // Match if any token hits — full NL sentences are reduced by AI adapters
      if (!tokens.some((t) => hay.includes(t))) return false;
    } else if (!hay.includes(query.q.toLowerCase())) {
      return false;
    }
  }

  return true;
}

function sortProducts(items: Product[], query: ListingQuery, brands: Brand[]): Product[] {
  const copy = [...items];
  switch (query.sort) {
    case "price_asc":
      return copy.sort((a, b) => a.price.amount - b.price.amount);
    case "price_desc":
      return copy.sort((a, b) => b.price.amount - a.price.amount);
    case "newest":
      return copy.sort(
        (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
      );
    case "best_selling":
      // Merchandising proxy from fixture badges/reviews — not live sales telemetry
      return copy.sort((a, b) => {
        const score = (p: Product) => {
          const featured = p.badges?.some((b) => /featured|best/i.test(b)) ? 2 : 0;
          const reviews = p.reviews?.length ?? 0;
          return featured * 1000 + reviews * 10 + Date.parse(p.createdAt) / 1e12;
        };
        return score(b) - score(a);
      });
    case "relevance":
    default: {
      if (!query.q) return copy;
      const q = query.q.toLowerCase();
      return copy.sort((a, b) => {
        const brandA = brands.find((br) => br.id === a.brandId)?.name ?? "";
        const brandB = brands.find((br) => br.id === b.brandId)?.name ?? "";
        const score = (p: Product, brand: string) => {
          const title = p.title.toLowerCase();
          if (title.startsWith(q)) return 0;
          if (title.includes(q)) return 1;
          if (brand.toLowerCase().includes(q)) return 2;
          return 3;
        };
        return score(a, brandA) - score(b, brandB);
      });
    }
  }
}

function buildFacets(
  matched: Product[],
  query: ListingQuery,
  brands: Brand[],
  category: Category | null,
): FilterFacet[] {
  const brandCounts = new Map<string, number>();
  const availabilityCounts = new Map<string, number>();
  const attrCounts = new Map<string, Map<string, number>>();

  let min = Number.POSITIVE_INFINITY;
  let max = 0;

  for (const product of matched) {
    const brand = brands.find((b) => b.id === product.brandId);
    if (brand) brandCounts.set(brand.slug, (brandCounts.get(brand.slug) ?? 0) + 1);
    availabilityCounts.set(
      product.availability,
      (availabilityCounts.get(product.availability) ?? 0) + 1,
    );
    min = Math.min(min, product.price.amount);
    max = Math.max(max, product.price.amount);
    for (const attr of product.attributes) {
      if (!attrCounts.has(attr.key)) attrCounts.set(attr.key, new Map());
      const map = attrCounts.get(attr.key)!;
      map.set(attr.value, (map.get(attr.value) ?? 0) + 1);
    }
  }

  if (!Number.isFinite(min)) {
    min = 0;
    max = 0;
  }

  const facets: FilterFacet[] = [
    {
      key: "brand",
      label: "Brand",
      type: "enum",
      options: brands.map((b) => ({
        value: b.slug,
        label: b.name,
        count: brandCounts.get(b.slug) ?? 0,
      })),
    },
    {
      key: "availability",
      label: "Availability",
      type: "availability",
      options: [
        { value: "in_stock", label: "In stock", count: availabilityCounts.get("in_stock") ?? 0 },
        { value: "low_stock", label: "Low stock", count: availabilityCounts.get("low_stock") ?? 0 },
        { value: "out_of_stock", label: "Out of stock", count: availabilityCounts.get("out_of_stock") ?? 0 },
        { value: "unknown", label: "Unknown", count: availabilityCounts.get("unknown") ?? 0 },
      ],
    },
    {
      key: "price",
      label: "Price (BDT)",
      type: "range",
      min,
      max,
    },
  ];

  const schema = category?.attributeSchema ?? [];
  for (const field of schema) {
    const counts = attrCounts.get(field.key) ?? new Map();
    facets.push({
      key: `attr.${field.key}`,
      label: field.label,
      type: field.type === "boolean" ? "boolean" : "enum",
      options:
        field.type === "boolean"
          ? [
              { value: "true", label: "Yes", count: counts.get("true") ?? 0 },
              { value: "false", label: "No", count: counts.get("false") ?? 0 },
            ]
          : (field.options ?? []).map((opt) => ({
              value: opt.value,
              label: opt.label,
              count: counts.get(opt.value) ?? 0,
            })),
    });
  }

  // Silence unused query lint in facet builder reserved for API parity
  void query;
  return facets;
}

/**
 * Product discovery adapter: live `/catalog/products` (+ `/catalog/facets` when asked).
 * Fixtures are used only when explicitly enabled — a live failure always throws.
 */
export async function searchProducts(
  query: ListingQuery,
  options?: { allowFixtures?: boolean; signal?: AbortSignal; withFacets?: boolean },
): Promise<PaginatedProductResponse> {
  if (!fixturesAllowed(options?.allowFixtures)) {
    return liveSearchProducts(query, options?.signal, { withFacets: options?.withFacets });
  }

  const fixtureSearch = (): PaginatedProductResponse => {
  const brands = fixtureBrands;
  const categories = fixtureCategories;
  const category = query.category
    ? categories.find((c) => c.slug === query.category) ?? null
    : null;

  // Facet counts should reflect the catalog under current category/brand scope
  // before attribute/price chips where possible — use pre-attribute match set for range bounds.
  const scoped = fixtureProducts.filter((product) =>
    matchesQuery(
      product,
      {
        ...query,
        attributes: undefined,
        minPrice: undefined,
        maxPrice: undefined,
        availability: undefined,
        q: undefined,
      },
      brands,
      categories,
    ),
  );

  const matched = fixtureProducts.filter((product) =>
    matchesQuery(product, query, brands, categories),
  );
  const sorted = sortProducts(matched, query, brands);
  const pageCount = Math.max(1, Math.ceil(sorted.length / query.pageSize) || 1);
  const page = Math.min(query.page, pageCount);
  const start = (page - 1) * query.pageSize;
  const items = sorted.slice(start, start + query.pageSize);

  return {
    source: "fixture",
    items,
    total: sorted.length,
    page,
    pageSize: query.pageSize,
    pageCount: sorted.length === 0 ? 0 : pageCount,
    facets: buildFacets(scoped.length ? scoped : matched, query, brands, category),
    query: { ...query, page },
  };
  };

  return fixtureSearch();
}

/**
 * Server-side listing load with facets; throws when the catalog API fails.
 * A `?page=` beyond the last page falls back to the last page.
 */
export async function loadProductListing(query: ListingQuery): Promise<PaginatedProductResponse> {
  const result = await searchProducts(query, { withFacets: true });
  if (result.pageCount > 0 && query.page > result.pageCount && result.page > result.pageCount) {
    return { ...(await searchProducts({ ...query, page: result.pageCount })), facets: result.facets };
  }
  return result;
}

/** `.catch` handler for listing pages: log server-side, then render the error state. */
export function catalogLoadFailed(error: unknown): null {
  console.error("[catalog] live listing load failed", error);
  return null;
}

export function toProductPageResult(response: PaginatedProductResponse): PageResult<Product> {
  return {
    items: response.items,
    page: response.page,
    pageSize: response.pageSize,
    total: response.total,
    totalPages: response.pageCount,
  };
}

export async function getProductBySlug(
  slug: string,
  options?: { allowFixtures?: boolean },
): Promise<Product | null> {
  const preferFixtures = fixturesAllowed(options?.allowFixtures);
  if (!preferFixtures) {
    try {
      return await liveGetProductBySlug(slug);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  }
  const { value } = await withLiveFallback(
    () => liveGetProductBySlug(slug),
    () => fixtureProducts.find((p) => p.slug === slug) ?? null,
    { preferFixtures },
  );
  return value;
}

export async function getProductById(
  id: string,
  options?: { allowFixtures?: boolean },
): Promise<Product | null> {
  const preferFixtures = fixturesAllowed(options?.allowFixtures);
  if (!preferFixtures) return liveGetProductById(id);
  const { value } = await withLiveFallback(
    () => liveGetProductById(id),
    () => fixtureProducts.find((p) => p.id === id) ?? null,
    { preferFixtures },
  );
  return value;
}

export async function getProductsByIds(
  ids: string[],
  options?: { allowFixtures?: boolean },
): Promise<Product[]> {
  if (!ids.length) return [];
  const preferFixtures = fixturesAllowed(options?.allowFixtures);
  if (preferFixtures) {
    const map = new Map(fixtureProducts.map((p) => [p.id, p]));
    return ids.map((id) => map.get(id)).filter((p): p is Product => Boolean(p));
  }
  const found: Product[] = [];
  for (const id of ids) {
    const p = await getProductById(id, options);
    if (p) found.push(p);
  }
  return found;
}

export async function getRelatedProducts(
  product: Product,
  options?: { allowFixtures?: boolean; limit?: number },
): Promise<Product[]> {
  const limit = options?.limit ?? 4;
  const related = await getProductsByIds(product.relatedProductIds ?? [], options);
  if (related.length >= limit) return related.slice(0, limit);

  if (!fixturesAllowed(options?.allowFixtures)) return related;

  // Fixture fill-in is local/hybrid only; live mode returns explicit relations above.
  const filler = fixtureProducts.filter(
    (p) => p.id !== product.id && p.categoryId === product.categoryId,
  );
  return [...related, ...filler].slice(0, limit);
}
