import type { Metadata } from "next";
import { CmsPageBridge } from "@/cms/CmsPageBridge";
import { cmsSeoToMetadata } from "@/cms/PageRenderer";
import { ReturnsPolicyDesignView } from "@/features/content/components/ReturnsPolicyDesignView";
import { resolvePublishedCmsPage } from "@/services/cms-page";

export async function generateMetadata(): Promise<Metadata> {
  const resolved = await resolvePublishedCmsPage("returns");
  return cmsSeoToMetadata(resolved.seo, {
    title: "Shipping, Delivery & Returns Policy Hub",
    description:
      "Climate-shielded transit, doorstep verification, guided returns, and audited refund telemetries across Bangladesh.",
  });
}

export default function ReturnsPolicyPage() {
  return <CmsPageBridge slug="returns" fallback={<ReturnsPolicyDesignView />} />;
}
