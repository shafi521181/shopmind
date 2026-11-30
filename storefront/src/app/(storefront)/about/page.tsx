import type { Metadata } from "next";
import { CmsPageBridge } from "@/cms/CmsPageBridge";
import { cmsSeoToMetadata } from "@/cms/PageRenderer";
import { AboutDesignView } from "@/features/about/components/AboutDesignView";
import { resolvePublishedCmsPage } from "@/services/cms-page";

const fallbackMeta = {
  title: "About Us",
  description:
    "ShopMind AI philosophy — thoughtful commerce, responsible AI, and curated atelier craft for Bangladesh.",
};

export async function generateMetadata(): Promise<Metadata> {
  const resolved = await resolvePublishedCmsPage("about", { locale: "en" });
  if (resolved.source === "cms" && resolved.seo) {
    return cmsSeoToMetadata(resolved.seo, fallbackMeta);
  }
  return fallbackMeta;
}

/**
 * Design/18.About.html — About body Design parity (StorefrontShell owns chrome).
 * Published CMS pages render via PageRenderer; unpublished drafts keep DesignView.
 */
export default function AboutPage() {
  return (
    <CmsPageBridge slug="about" fallback={<AboutDesignView />} />
  );
}
