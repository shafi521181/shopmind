import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CmsEditorialBand } from "@/cms/CmsEditorialBand";
import { JsonLd } from "@/components/seo/JsonLd";
import { CatalogUnavailable, ProductListingView } from "@/features/catalog/components";
import { CategoryElectronicsView } from "@/features/categories/components";
import {
  catalogLoadFailed,
  getCategoryBySlug,
  listBrands,
  listCategories,
  loadProductListing,
} from "@/services/catalog";
import { parseListingQuery } from "@/lib/listing-query";
import { buildPublicMetadata } from "@/lib/seo/metadata";
import { breadcrumbListJsonLd } from "@/lib/seo/json-ld";
import { categoryCanonicalPath, listingCanonicalPath } from "@/lib/seo/urls";
import { Skeleton } from "@/components/ui/Skeleton";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Design Category Details Page — Electronics (and audio-tech alias). */
const DESIGN_ELECTRONICS_SLUGS = new Set(["electronics", "audio-tech"]);

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const sp = await searchParams;
  const category = await getCategoryBySlug(slug).catch(() => null);
  if (!category) {
    return { title: "Category", robots: { index: false, follow: false } };
  }
  // Filters/sort/pagination → canonical clean category URL (no duplicate indexables).
  const canonical = listingCanonicalPath(categoryCanonicalPath(category.slug), sp);
  return buildPublicMetadata({
    title: category.title,
    description: category.description ?? `Shop ${category.title} at ShopMind AI.`,
    canonical,
    image: category.imageUrl,
    imageAlt: category.imageAlt || category.title,
  });
}

async function CategoryListing({
  slug,
  searchParams,
}: {
  slug: string;
  searchParams: Record<string, string | string[] | undefined>;
}) {
  if (DESIGN_ELECTRONICS_SLUGS.has(slug)) {
    const catalog = await Promise.all([
      loadProductListing(parseListingQuery(searchParams, { category: slug })),
      listBrands({ strict: true }),
      listCategories({ strict: true }),
    ]).catch(catalogLoadFailed);
    if (catalog && !catalog[2].some((c) => c.slug === slug)) notFound();
    return (
      <>
        <CmsEditorialBand slug={`category-${slug}-editorial`} />
        {catalog ? (
          <CategoryElectronicsView
            initial={catalog[0]}
            categorySlug={slug}
            brands={catalog[1]}
            categories={catalog[2]}
          />
        ) : (
          <CatalogUnavailable />
        )}
      </>
    );
  }

  const categories = await listCategories({ strict: true }).catch(catalogLoadFailed);
  if (!categories) return <CatalogUnavailable />;
  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();

  const query = parseListingQuery(searchParams, { category: category.slug });
  const catalog = await Promise.all([
    loadProductListing(query),
    listBrands({ strict: true }),
  ]).catch(catalogLoadFailed);
  if (!catalog) return <CatalogUnavailable />;
  const [result, brands] = catalog;

  return (
    <>
      {/* CMS editorial only — filters/sort/grid remain DOMAIN catalog */}
      <CmsEditorialBand slug={`category-${category.slug}-editorial`} />
      <ProductListingView
        context={{ kind: "category", category }}
        initial={result}
        brands={brands}
        aiPrompts={[
          {
            label: `Best in ${category.title}`,
            href: `/categories/${category.slug}?sort=relevance`,
          },
          {
            label: "Newest arrivals",
            href: `/categories/${category.slug}?sort=newest`,
          },
        ]}
      />
    </>
  );
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;

  return (
    <Suspense
      fallback={
        <div className="container-shop py-10">
          <Skeleton className="mb-6 h-10 w-64" />
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
      }
    >
      <CategoryListing slug={slug} searchParams={sp} />
    </Suspense>
  );
}
