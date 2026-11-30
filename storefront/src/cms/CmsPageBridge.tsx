import type { ReactNode } from "react";
import { PageRenderer } from "@/cms/PageRenderer";
import { resolveCmsArticles, resolvePublishedCmsPage } from "@/services/cms-page";
import type { CmsDevice, CmsLocale } from "@/types/cms";

type Props = {
  slug: string;
  locale?: CmsLocale;
  device?: CmsDevice;
  /** Stitch DesignView — used when CMS page is unpublished / unreachable. */
  fallback: ReactNode;
  loadArticles?: boolean;
};

/**
 * Published CMS → PageRenderer. Otherwise explicit DesignView fallback
 * (never silently pretends fixture content is published CMS).
 */
export async function CmsPageBridge({
  slug,
  locale = "en",
  device = "desktop",
  fallback,
  loadArticles = false,
}: Props) {
  const resolved = await resolvePublishedCmsPage(slug, { locale, device });

  if (resolved.source !== "cms" || !resolved.page) {
    return (
      <>
        {/* Explicit compatibility fallback — Design parity until page is published */}
        {fallback}
      </>
    );
  }

  const articles = loadArticles ? await resolveCmsArticles(locale) : [];
  return <PageRenderer resolved={resolved} articles={articles} />;
}
