import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CmsEditorialBand } from "@/cms/CmsEditorialBand";
import { JsonLd } from "@/components/seo/JsonLd";
import { BrandDetailsDesignView } from "@/features/brands/components/BrandDetailsDesignView";
import { CatalogUnavailable } from "@/features/catalog/components";
import { parseListingQuery } from "@/lib/listing-query";
import { catalogLoadFailed, getBrandBySlug, loadProductListing } from "@/services/catalog";
import { buildPublicMetadata } from "@/lib/seo/metadata";
import { breadcrumbListJsonLd } from "@/lib/seo/json-ld";
import { brandCanonicalPath, listingCanonicalPath } from "@/lib/seo/urls";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const sp = await searchParams;
  const brand = await getBrandBySlug(slug, { strict: true }).catch(() => null);
  if (!brand) return { title: "Brand", robots: { index: false, follow: false } };
  const canonical = listingCanonicalPath(brandCanonicalPath(brand.slug), sp);
  return buildPublicMetadata({
    title: brand.name,
    description: brand.description ?? `Shop ${brand.name} products at ShopMind AI.`,
    canonical,
    image: brand.imageUrl,
    imageAlt: brand.imageAlt || brand.name,
  });
}

export default async function BrandPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const query = parseListingQuery(await searchParams, { brand: [slug] });
  const catalog = await Promise.all([
    getBrandBySlug(slug, { strict: true }),
    loadProductListing(query),
  ]).catch(catalogLoadFailed);

  if (catalog && !catalog[0]) notFound();

  const brand = catalog?.[0];

  return (
    <>
      {brand ? (
        <JsonLd
          data={breadcrumbListJsonLd([
            { name: "Home", path: "/" },
            { name: "Brands", path: "/brands" },
            { name: brand.name, path: brandCanonicalPath(brand.slug) },
          ])}
        />
      ) : null}
      <CmsEditorialBand slug={`brand-${slug}-editorial`} />
      {brand ? (
        <BrandDetailsDesignView brand={brand} initial={catalog![1]} />
      ) : (
        <CatalogUnavailable />
      )}
    </>
  );
}
