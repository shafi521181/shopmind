import type { Metadata } from "next";
import { PageRenderer } from "@/cms/PageRenderer";
import { CatalogUnavailable } from "@/features/catalog/components";
import { ShopCatalogyView } from "@/features/shop/components";
import { parseListingQuery } from "@/lib/listing-query";
import { catalogLoadFailed, listBrands, listCategories, loadProductListing } from "@/services/catalog";
import { resolvePublishedCmsPage } from "@/services/cms-page";
import { buildPublicMetadata } from "@/lib/seo/metadata";
import { listingCanonicalPath } from "@/lib/seo/urls";

type MetaProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ searchParams }: MetaProps): Promise<Metadata> {
  const sp = await searchParams;
  return buildPublicMetadata({
    title: "Shop",
    description:
      "Browse the ShopMind curated vault — fashion, audio, home, fragrance, and accessories.",
    canonical: listingCanonicalPath("/shop", sp),
  });
}

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/**
 * Catalog PLP remains DOMAIN-owned (ShopCatalogyView).
 * Optional published CMS page `shop-editorial` injects promo/AI editorial above the grid.
 */
export default async function ShopPage({ searchParams }: Props) {
  const query = parseListingQuery(await searchParams);
  const [editorial, catalog] = await Promise.all([
    resolvePublishedCmsPage("shop-editorial"),
    Promise.all([
      loadProductListing(query),
      listBrands({ strict: true }),
      listCategories({ strict: true }),
    ]).catch(catalogLoadFailed),
  ]);

  return (
    <>
      {editorial.source === "cms" && editorial.sections.length > 0 ? (
        <PageRenderer resolved={editorial} className="w-full bg-surface" />
      ) : null}
      {catalog ? (
        <ShopCatalogyView initial={catalog[0]} brands={catalog[1]} categories={catalog[2]} />
      ) : (
        <CatalogUnavailable />
      )}
    </>
  );
}
