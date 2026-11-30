import { apiClient, type ApiData } from "@/lib/api-client";
import type {
  CmsArticle,
  CmsDevice,
  CmsGlobalSection,
  CmsLocale,
  CmsPagePayload,
  CmsPreviewPayload,
  CmsSection,
} from "@/types/cms";

export async function liveHomepage(locale: CmsLocale = "en") {
  return apiClient<ApiData<{ page?: unknown; sections?: CmsSection[]; seo?: unknown }>>({
    path: `/cms/homepage?locale=${locale}`,
    cache: "no-store",
    next: { tags: ["cms", "cms-page-home"] },
  });
}

export async function liveCmsPage(
  slug: string,
  options?: { locale?: CmsLocale; device?: CmsDevice },
) {
  const qs = new URLSearchParams();
  if (options?.locale) qs.set("locale", options.locale);
  if (options?.device) qs.set("device", options.device);
  const query = qs.toString();
  return apiClient<ApiData<CmsPagePayload>>({
    path: `/cms/pages/${encodeURIComponent(slug)}${query ? `?${query}` : ""}`,
    cache: "no-store",
    next: { tags: ["cms", `cms-page-${slug}`] },
  });
}

export async function liveCmsGlobals(locale: CmsLocale = "en") {
  return apiClient<ApiData<CmsGlobalSection[]>>({
    path: `/cms/global-sections?locale=${locale}`,
    cache: "no-store",
    next: { tags: ["cms", "cms-globals"] },
  });
}

export async function liveCmsPreview(token: string) {
  return apiClient<ApiData<CmsPreviewPayload>>({
    path: `/cms/preview?token=${encodeURIComponent(token)}`,
    cache: "no-store",
  });
}

export async function liveCmsArticles(
  locale: CmsLocale = "en",
  options?: { timeoutMs?: number; type?: string },
) {
  const qs = new URLSearchParams({ locale });
  if (options?.type) qs.set("type", options.type);
  return apiClient<ApiData<{ data?: CmsArticle[] } | CmsArticle[]>>({
    path: `/cms/articles?${qs.toString()}`,
    timeoutMs: options?.timeoutMs,
    cache: "no-store",
    next: { tags: ["cms", "cms-articles"] },
  });
}

export async function liveCmsArticle(slug: string, locale: CmsLocale = "en") {
  return apiClient<ApiData<{ article?: CmsArticle } | CmsArticle>>({
    path: `/cms/articles/${encodeURIComponent(slug)}?locale=${locale}`,
    cache: "no-store",
    next: { tags: ["cms", `cms-article-${slug}`] },
  });
}

export async function liveResolveRedirect(path: string) {
  return apiClient<ApiData<{ from_path: string; to_path: string; status_code: number } | null>>({
    path: `/cms/redirects/resolve?path=${encodeURIComponent(path)}`,
    cache: "no-store",
  });
}
