import type { MetadataRoute } from "next";
import { env } from "@/config/env";
import { liveCmsArticles } from "@/services/live/cms-api";
import { apiClient, type ApiData } from "@/lib/api-client";
import {
  fetchPublicBrandSlugs,
  fetchPublicCategorySlugs,
  fetchPublicProductSlugs,
} from "@/lib/seo/sitemap-fetch";
import { SITEMAP_STATIC_PATHS } from "@/lib/seo/indexing";

/**
 * Public sitemap — static routes + published CMS articles, products, categories & brands.
 * Respects `seo.sitemap_enabled`. Draft/unpublished catalog never listed (public APIs only).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env.appUrl.replace(/\/$/, "");

  try {
    const seoSettings = await apiClient<ApiData<{ sitemap_enabled?: boolean }>>({
      path: "/cms/seo/settings",
      timeoutMs: 3_000,
    });
    if (seoSettings.data?.sitemap_enabled === false) {
      return [];
    }
  } catch {
    // Fallback to enabled if settings endpoint unreachable at build/SSR time.
  }

  const entries: MetadataRoute.Sitemap = SITEMAP_STATIC_PATHS.map((path) => ({
    url: `${base}${path === "/" ? "" : path}`,
    changeFrequency: path === "/" ? "daily" : "weekly",
    priority: path === "/" ? 1 : 0.7,
  }));

  try {
    const articles = await liveCmsArticles("en", { timeoutMs: 4_000 });
    const list = Array.isArray(articles.data)
      ? articles.data
      : Array.isArray((articles.data as { data?: unknown })?.data)
        ? ((articles.data as { data: { slug?: string }[] }).data)
        : [];
    for (const article of list) {
      if (article && typeof article === "object" && "slug" in article && typeof article.slug === "string") {
        entries.push({
          url: `${base}/journal/${article.slug}`,
          changeFrequency: "weekly",
          priority: 0.6,
        });
      }
    }
  } catch {
    // Articles optional.
  }

  try {
    const products = await fetchPublicProductSlugs(20);
    for (const p of products) {
      if (p.slug) {
        entries.push({
          url: `${base}/products/${p.slug}`,
          changeFrequency: "daily",
          priority: 0.8,
          ...(p.updated_at ? { lastModified: new Date(p.updated_at) } : {}),
        });
      }
    }
  } catch {
    // Optional catalog enrichment.
  }

  try {
    const categories = await fetchPublicCategorySlugs();
    for (const c of categories) {
      if (c.slug) {
        entries.push({
          url: `${base}/categories/${c.slug}`,
          changeFrequency: "weekly",
          priority: 0.7,
        });
      }
    }
  } catch {
    // Optional categories enrichment.
  }

  try {
    const brands = await fetchPublicBrandSlugs();
    for (const b of brands) {
      if (b.slug) {
        entries.push({
          url: `${base}/brands/${b.slug}`,
          changeFrequency: "weekly",
          priority: 0.6,
        });
      }
    }
  } catch {
    // Optional brands enrichment.
  }

  return entries;
}
