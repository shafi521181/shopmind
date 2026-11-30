import { apiClient, type ApiData } from "@/lib/api-client";

type SlugRow = { slug?: string; updated_at?: string | null };

function unwrapList(payload: unknown): SlugRow[] {
  if (Array.isArray(payload)) return payload as SlugRow[];
  if (payload && typeof payload === "object" && "data" in payload) {
    const inner = (payload as { data?: unknown }).data;
    if (Array.isArray(inner)) return inner as SlugRow[];
  }
  return [];
}

function lastPage(payload: unknown): number {
  if (payload && typeof payload === "object" && "meta" in payload) {
    const meta = (payload as { meta?: { last_page?: number } }).meta;
    if (meta?.last_page && Number.isFinite(meta.last_page)) {
      return Math.max(1, Math.min(50, Number(meta.last_page)));
    }
  }
  return 1;
}

/**
 * Paginate public catalog products for sitemap (published-only via public API).
 * Caps pages to avoid runaway SSR; unpublished never appear on this endpoint.
 */
export async function fetchPublicProductSlugs(maxPages = 20): Promise<SlugRow[]> {
  const rows: SlugRow[] = [];
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages && page <= maxPages) {
    const res = await apiClient<{ data: unknown; meta?: { last_page?: number } }>({
      path: `/catalog/products?per_page=100&page=${page}`,
      timeoutMs: 5_000,
    });
    const list = unwrapList(res.data);
    rows.push(...list.filter((r) => typeof r.slug === "string" && r.slug.length > 0));
    totalPages = lastPage(res);
    if (list.length === 0) break;
    page += 1;
  }

  return rows;
}

export async function fetchPublicCategorySlugs(): Promise<SlugRow[]> {
  const res = await apiClient<ApiData<SlugRow[]>>({
    path: "/catalog/categories",
    timeoutMs: 4_000,
  });
  return unwrapList(res.data).filter((r) => typeof r.slug === "string" && r.slug.length > 0);
}

export async function fetchPublicBrandSlugs(): Promise<SlugRow[]> {
  const res = await apiClient<ApiData<SlugRow[]>>({
    path: "/catalog/brands",
    timeoutMs: 4_000,
  });
  return unwrapList(res.data).filter((r) => typeof r.slug === "string" && r.slug.length > 0);
}
