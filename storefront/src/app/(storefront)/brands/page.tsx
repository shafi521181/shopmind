import type { Metadata } from "next";
import { CmsEditorialBand } from "@/cms/CmsEditorialBand";
import { BrandsDesignView } from "@/features/brands/components/BrandsDesignView";
import { CatalogUnavailable } from "@/features/catalog/components";
import { catalogLoadFailed, listBrands } from "@/services/catalog";

export const metadata: Metadata = {
  title: "Brands",
  description: "Browse every brand in the ShopMind AI catalog, A to Z.",
};

export default async function BrandsIndexPage() {
  const brands = await listBrands({ strict: true }).catch(catalogLoadFailed);

  return (
    <>
      <CmsEditorialBand slug="brands-editorial" />
      {brands ? <BrandsDesignView brands={brands} /> : <CatalogUnavailable />}
    </>
  );
}
