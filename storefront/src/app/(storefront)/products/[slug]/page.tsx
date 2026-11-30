import type { Metadata } from "next";
import Link from "next/link";
import { CmsEditorialBand } from "@/cms/CmsEditorialBand";
import { PageBreadcrumbs } from "@/components/layout/PageBreadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { EmptyState } from "@/components/ui/EmptyState";
import { CatalogUnavailable } from "@/features/catalog/components";
import { ProductDetailView } from "@/features/pdp/components";
import { htmlToPlainText } from "@/lib/safe-html";
import { buildPublicMetadata } from "@/lib/seo/metadata";
import { breadcrumbListJsonLd, productJsonLd } from "@/lib/seo/json-ld";
import { productCanonicalPath } from "@/lib/seo/urls";
import {
  getProductBySlug,
  getRelatedProducts,
  listBrands,
  listCategories,
} from "@/services/catalog";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug).catch(() => null);
  if (!product) {
    return { title: "Product", robots: { index: false, follow: false } };
  }
  const canonical = product.canonicalUrl || productCanonicalPath(product.slug);
  return buildPublicMetadata({
    title: product.seoTitle || product.title,
    description:
      product.seoDescription || htmlToPlainText(product.description ?? "", 160) || undefined,
    canonical,
    image: product.imageUrl,
    imageAlt: product.imageAlt || product.title,
    type: "product",
  });
}

export default async function ProductDetailPage({ params }: Props) {
  const { slug } = await params;

  let product;
  try {
    product = await getProductBySlug(slug);
  } catch {
    return <CatalogUnavailable title="We couldn’t load this product" />;
  }

  if (!product) {
    return (
      <main className="container-shop py-16">
        <EmptyState
          title="Product not found"
          description="This product is not in the published catalog."
          action={
            <Link href="/shop" className="font-semibold text-ai-violet underline">
              Back to shop
            </Link>
          }
        />
      </main>
    );
  }

  const extras = await Promise.all([
    listCategories({ strict: true }),
    listBrands({ strict: true }),
    getRelatedProducts(product),
  ]).catch(() => null);
  const categories = extras?.[0] ?? [];
  const brands = extras?.[1] ?? [];
  const related = extras?.[2] ?? [];

  const category = categories.find((c) => c.id === product.categoryId)
    ?? (product.categoryTitle
      ? {
          id: product.categoryId,
          slug: product.categorySlug || product.categoryId,
          title: product.categoryTitle,
          attributeSchema: [],
        }
      : null);
  const brand = brands.find((b) => b.id === product.brandId)
    ?? (product.brandName
      ? { id: product.brandId, slug: product.brandSlug || product.brandId, name: product.brandName }
      : null);

  const crumbs = [
    { name: "Home", path: "/" },
    { name: "Shop", path: "/shop" },
    ...(category ? [{ name: category.title, path: `/categories/${category.slug}` }] : []),
    { name: product.title, path: productCanonicalPath(product.slug) },
  ];

  return (
    <>
      <JsonLd data={productJsonLd(product, { brandName: brand?.name, canonicalPath: productCanonicalPath(product.slug) })} />
      <JsonLd data={breadcrumbListJsonLd(crumbs)} />
      <PageBreadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Shop", href: "/shop" },
          ...(category
            ? [{ label: category.title, href: `/categories/${category.slug}` }]
            : []),
          { label: product.title },
        ]}
      />
      <main className="container-shop pb-16">
        <ProductDetailView
          product={product}
          brand={brand}
          category={category}
          related={related}
          brands={brands}
        />
      </main>
      {/* FAQ / buying tips / CTA — CMS only; transactional facts stay DOMAIN */}
      <CmsEditorialBand slug={`product-${product.slug}-editorial`} placement="below" />
    </>
  );
}
