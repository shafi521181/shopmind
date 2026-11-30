import type { Metadata } from "next";
import { CmsPageBridge } from "@/cms/CmsPageBridge";
import { cmsSeoToMetadata } from "@/cms/PageRenderer";
import { ContactDesignView } from "@/features/support/components/ContactDesignView";
import { resolvePublishedCmsPage } from "@/services/cms-page";

export async function generateMetadata(): Promise<Metadata> {
  const resolved = await resolvePublishedCmsPage("contact");
  return cmsSeoToMetadata(resolved.seo, {
    title: "Contact Us",
    description:
      "Business inquiries, B2B procurement, supplier alliance, and Gulshan atelier contact for ShopMind AI.",
  });
}

export default function ContactPage() {
  return <CmsPageBridge slug="contact" fallback={<ContactDesignView />} />;
}
