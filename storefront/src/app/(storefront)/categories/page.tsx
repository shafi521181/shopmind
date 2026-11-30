import type { Metadata } from "next";
import { CmsEditorialBand } from "@/cms/CmsEditorialBand";
import { CatalogUnavailable } from "@/features/catalog/components";
import { CategoryElectronicsView } from "@/features/categories/components";
import { parseListingQuery } from "@/lib/listing-query";
import { catalogLoadFailed, listBrands, listCategories, loadProductListing } from "@/services/catalog";

export const metadata: Metadata = {
  title: "Categories",
  description: "Browse every ShopMind AI category with live prices and stock status.",
};

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function CategoriesPage({ searchParams }: Props) {
  const catalog = await Promise.all([
    loadProductListing(parseListingQuery(await searchParams)),
    listBrands({ strict: true }),
    listCategories({ strict: true }),
  ]).catch(catalogLoadFailed);

  return (
    <>
      <CmsEditorialBand slug="categories-editorial" />
      {catalog ? (
        <CategoryElectronicsView initial={catalog[0]} brands={catalog[1]} categories={catalog[2]} />
      ) : (
        <CatalogUnavailable />
      )}
    </>
  );
}
