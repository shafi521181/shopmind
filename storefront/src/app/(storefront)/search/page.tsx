import type { Metadata } from "next";
import { CmsEditorialBand } from "@/cms/CmsEditorialBand";
import { AiSearchResultsDesignView } from "@/features/ai/components/AiSearchResultsDesignView";
import { parseListingQuery } from "@/lib/listing-query";
import { CatalogUnavailable } from "@/features/catalog/components";
import { catalogLoadFailed, listBrands, loadProductListing } from "@/services/catalog";

export const metadata: Metadata = {
  title: "AI Search Results",
  description:
    "Intelligent product discovery — natural-language search with intent-aware curated matches.",
  robots: { index: false, follow: false },
};

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function SearchPage({ searchParams }: Props) {
  const query = parseListingQuery(await searchParams);
  const catalog = await Promise.all([
    loadProductListing(query),
    listBrands({ strict: true }),
  ]).catch(catalogLoadFailed);

  return (
    <>
      <CmsEditorialBand slug="search-editorial" />
      {catalog ? (
        <AiSearchResultsDesignView initial={catalog[0]} brands={catalog[1]} />
      ) : (
        <CatalogUnavailable title="We couldn’t search the catalog right now" />
      )}
    </>
  );
}
