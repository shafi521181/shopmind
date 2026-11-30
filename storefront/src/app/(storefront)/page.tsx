import type { Metadata } from "next";
import { Suspense } from "react";
import { cmsSeoToMetadata } from "@/cms/PageRenderer";
import { JsonLd } from "@/components/seo/JsonLd";
import { CatalogUnavailable } from "@/features/catalog/components";
import { HomePageSkeleton, HomePageView } from "@/features/home/components";
import { getHomepagePayload } from "@/services/homepage";
import { resolvePublishedCmsPage } from "@/services/cms-page";
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo/json-ld";
import { absoluteUrl } from "@/lib/seo/urls";

export async function generateMetadata(): Promise<Metadata> {
  const fallback = {
    title: "ShopMind AI — Less browsing. Better decisions. Faster shopping.",
    description:
      "Premium AI-first single-vendor eCommerce for Bangladesh. Search by keyword or natural language, explore curated categories, and check out with or without AI.",
  };
  let resolved;
  try {
    resolved = await resolvePublishedCmsPage("home");
  } catch {
    resolved = { seo: null };
  }
  const mapped = cmsSeoToMetadata(resolved.seo, fallback);
  const canonical = mapped.alternates?.canonical ?? absoluteUrl("/");
  return {
    ...mapped,
    alternates: { canonical },
    openGraph: {
      title: mapped.title,
      description: mapped.description,
      type: "website",
      url: typeof canonical === "string" ? canonical : absoluteUrl("/"),
      ...(typeof mapped.openGraph === "object" ? mapped.openGraph : {}),
    },
  };
}

/**
 * CMS-SF-1: published CMS homepage maps into premium HomePageView (no redesign).
 * Draft/unpublished CMS never appears — catalog-safe shell instead.
 * Browser E2E Admin→storefront: SKIPPED (isolated unit/feature tests cover path).
 */
async function HomeContent() {
  try {
    const data = await getHomepagePayload({ allowFixtures: false });
    return <HomePageView data={data} />;
  } catch {
    return <CatalogUnavailable title="We couldn’t load the homepage" />;
  }
}

export default function HomePage() {
  return (
    <>
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={websiteJsonLd()} />
      <Suspense fallback={<HomePageSkeleton />}>
        <HomeContent />
      </Suspense>
    </>
  );
}
