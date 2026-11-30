import type { AvailabilityStatus, Product } from "@/types/catalog";
import { absoluteUrl } from "@/lib/seo/urls";
import { env } from "@/config/env";

export type BreadcrumbItem = { name: string; path: string };

/** Map trusted catalog availability only — never invent stock. */
export function schemaAvailability(status: AvailabilityStatus | undefined): string | undefined {
  switch (status) {
    case "in_stock":
    case "low_stock":
      return "https://schema.org/InStock";
    case "out_of_stock":
      return "https://schema.org/OutOfStock";
    default:
      return undefined;
  }
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: env.appName,
    url: absoluteUrl("/"),
    logo: absoluteUrl("/icons/icon-512.png"),
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: env.appName,
    url: absoluteUrl("/"),
    potentialAction: {
      "@type": "SearchAction",
      target: `${absoluteUrl("/search")}?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function breadcrumbListJsonLd(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/**
 * Product structured data from trusted catalog fields only.
 * Omits aggregateRating / review unless real rating data is present (never fabricated).
 */
export function productJsonLd(
  product: Product,
  opts?: { canonicalPath?: string; brandName?: string | null },
) {
  const url = absoluteUrl(opts?.canonicalPath ?? `/products/${product.slug}`);
  const availability = schemaAvailability(product.availability);
  const images = [
    product.imageUrl,
    ...(product.gallery ?? []).map((g) => g.url),
  ].filter(Boolean);

  const offer: Record<string, unknown> = {
    "@type": "Offer",
    url,
    priceCurrency: product.price.currency || "BDT",
    price: Number(product.price.amount).toFixed(2),
    itemCondition: "https://schema.org/NewCondition",
  };
  if (availability) {
    offer.availability = availability;
  }

  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description:
      product.seoDescription ||
      product.description?.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 500) ||
      undefined,
    sku: product.variants.find((v) => v.id)?.id,
    image: images.length ? images : undefined,
    url,
    offers: offer,
  };

  if (opts?.brandName || product.brandName) {
    data.brand = {
      "@type": "Brand",
      name: opts?.brandName || product.brandName,
    };
  }

  return data;
}
