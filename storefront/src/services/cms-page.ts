import { ApiError } from "@/lib/api-client";
import { withLiveFallback } from "@/lib/integration-mode";
import { filterPublicSections } from "@/cms/section-utils";
import {
  liveCmsArticle,
  liveCmsArticles,
  liveCmsGlobals,
  liveCmsPage,
  liveCmsPreview,
  liveResolveRedirect,
} from "@/services/live/cms-api";
import type {
  CmsArticle,
  CmsDevice,
  CmsGlobalSection,
  CmsLocale,
  CmsPage,
  CmsPreviewPayload,
  CmsSection,
  CmsSeo,
  ResolvedCmsPage,
} from "@/types/cms";

function normalizePayload(raw: unknown): { page: CmsPage; sections: CmsSection[]; seo: CmsSeo | null } | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as {
    page?: CmsPage & { og_image_path?: string | null };
    sections?: CmsSection[];
    seo?: CmsSeo | null;
  };
  if (!data.page || typeof data.page !== "object") return null;
  const sections = Array.isArray(data.sections)
    ? data.sections
    : Array.isArray(data.page.sections)
      ? data.page.sections
      : [];
  const canonical = data.seo?.canonical ?? data.seo?.canonical_url ?? data.page.canonical_url ?? null;
  return {
    page: data.page,
    sections,
    seo: {
      title: data.seo?.title ?? data.page.seo_title ?? data.page.title,
      description: data.seo?.description ?? data.page.seo_description,
      canonical,
      canonical_url: canonical,
      keywords: data.seo?.keywords ?? data.page.seo_keywords,
      noindex: data.seo?.noindex ?? data.page.noindex,
      og_image_path: data.seo?.og_image_path ?? data.page.og_image_path,
      og_image_url: data.seo?.og_image_url,
      open_graph: data.seo?.open_graph ?? null,
    },
  };
}

export async function resolvePublishedCmsPage(
  slug: string,
  options?: { locale?: CmsLocale; device?: CmsDevice },
): Promise<ResolvedCmsPage> {
  const locale = options?.locale ?? "en";
  const device = options?.device ?? "desktop";

  // Unpublished/missing CMS pages are a normal empty state — never crash PLP/home shells.
  try {
    const res = await liveCmsPage(slug, { locale, device });
    const normalized = normalizePayload(res.data);
    if (!normalized) {
      return { source: "cms", page: null, sections: [], seo: null, isPreview: false };
    }
    return {
      source: "cms",
      page: normalized.page,
      sections: filterPublicSections(normalized.sections, device),
      seo: normalized.seo,
      isPreview: false,
    };
  } catch (err) {
    if (err instanceof ApiError && (err.status === 404 || err.code === "cms_page_not_found")) {
      return { source: "cms", page: null, sections: [], seo: null, isPreview: false };
    }
    // Soft-empty for optional editorial overlays; callers that require CMS should check page.
    return { source: "cms", page: null, sections: [], seo: null, isPreview: false };
  }
}

export async function resolveCmsPreview(token: string): Promise<ResolvedCmsPage> {
  const res = await liveCmsPreview(token);
  const payload = res.data as CmsPreviewPayload;
  const page = payload.page as CmsPage;
  const sections = filterPublicSections(
    (payload.sections as CmsSection[]) ?? [],
    payload.device === "mobile" ? "mobile" : "desktop",
  );

  return {
    source: "preview",
    page: page ?? null,
    sections,
    seo: {
      ...(payload.seo ?? {}),
      noindex: true,
      robots: "noindex,nofollow",
    },
    isPreview: true,
  };
}

export async function resolveCmsArticles(
  locale: CmsLocale = "en",
  options?: { type?: string },
): Promise<CmsArticle[]> {
  const { value } = await withLiveFallback(
    async () => {
      const res = await liveCmsArticles(locale, options);
      const data = res.data as { data?: CmsArticle[] } | CmsArticle[];
      if (Array.isArray(data)) return data;
      if (data && Array.isArray(data.data)) return data.data;
      return [];
    },
    () => [] as CmsArticle[],
  );
  return value.filter((a) => !a.status || a.status === "published");
}

export async function resolveCmsArticle(slug: string, locale: CmsLocale = "en"): Promise<CmsArticle | null> {
  const { value } = await withLiveFallback(
    async () => {
      const res = await liveCmsArticle(slug, locale);
      const data = res.data as { article?: CmsArticle } | CmsArticle;
      if (data && typeof data === "object" && "article" in data && data.article) return data.article;
      if (data && typeof data === "object" && "slug" in data) return data as CmsArticle;
      return null;
    },
    () => null,
  );
  return value;
}

export async function resolvePublishedGlobalSections(locale: CmsLocale = "en"): Promise<CmsGlobalSection[]> {
  const { value } = await withLiveFallback(
    async () => {
      const res = await liveCmsGlobals(locale);
      return Array.isArray(res.data) ? res.data : [];
    },
    () => [] as CmsGlobalSection[],
  );
  return value;
}

export async function resolveSeoRedirect(
  path: string,
): Promise<{ to_path: string; status_code: number } | null> {
  const { value } = await withLiveFallback(
    async () => {
      const res = await liveResolveRedirect(path);
      return res.data ?? null;
    },
    () => null,
  );
  return value;
}
