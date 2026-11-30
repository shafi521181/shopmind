import type { Metadata } from "next";
import { CmsPageBridge } from "@/cms/CmsPageBridge";
import { cmsSeoToMetadata } from "@/cms/PageRenderer";
import { HelpCenterDesignView } from "@/features/support/components/HelpCenterDesignView";
import { resolvePublishedCmsPage } from "@/services/cms-page";

const fallbackMeta = {
  title: "Help Center",
  description:
    "ShopMind Atelier Client Care — search verified answers, track orders, and reach VIP concierge support.",
};

export async function generateMetadata(): Promise<Metadata> {
  const resolved = await resolvePublishedCmsPage("help", { locale: "en" });
  if (resolved.source === "cms" && resolved.seo) {
    return cmsSeoToMetadata(resolved.seo, fallbackMeta);
  }
  return fallbackMeta;
}

/**
 * Design/14. Customer Support & Help Center.html — body Design parity.
 * CMS composition when published; DesignView fallback otherwise.
 */
export default function HelpPage() {
  return (
    <CmsPageBridge slug="help" fallback={<HelpCenterDesignView />} />
  );
}
