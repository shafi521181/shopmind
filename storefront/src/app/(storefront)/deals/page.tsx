import type { Metadata } from "next";
import { CmsEditorialBand } from "@/cms/CmsEditorialBand";
import { DealsDesignView } from "@/features/deals/components/DealsDesignView";
import { parseListingQuery } from "@/lib/listing-query";
import { CatalogUnavailable } from "@/features/catalog/components";
import { catalogLoadFailed, listBrands, listCategories, searchProducts } from "@/services/catalog";

export const metadata: Metadata = {
  title: "Deals & Offers",
  description:
    "Explore ShopMind atelier flash edits, curated bundles, vouchers, and authenticated offers.",
};

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function DealsPage({ searchParams }: Props) {
  const query = parseListingQuery(await searchParams, { onSale: true });
  const catalog = await Promise.all([
    searchProducts(query, { allowFixtures: false, withFacets: true }),
    listBrands({ allowFixtures: false }),
    listCategories({ allowFixtures: false }),
  ]).catch(catalogLoadFailed);

  return (
    <>
      <CmsEditorialBand slug="deals-editorial" />
      {catalog ? (
        <DealsDesignView initial={catalog[0]} brands={catalog[1]} categories={catalog[2]} />
      ) : (
        <CatalogUnavailable title="We couldn’t load current offers" />
      )}
    </>
  );
}
