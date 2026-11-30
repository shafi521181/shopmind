import type { CategoryElectronicsProduct } from "@/data/fixtures/category-electronics";
import type { ShopCatalogyProduct } from "@/data/fixtures/shop-catalogy";
import { availabilityLabel } from "@/lib/product-mapper";
import type { AvailabilityStatus, Brand, Category, Product } from "@/types/catalog";

export type CatalogLookups = {
  brandName: (brandId: string) => string;
  categorySlug: (categoryId: string) => string;
};

export function buildCatalogLookups(brands: Brand[], categories: Category[]): CatalogLookups {
  const brandById = new Map(brands.map((b) => [b.id, b.name]));
  const categoryById = new Map(categories.map((c) => [c.id, c.slug]));
  return {
    brandName: (id) => brandById.get(id) ?? "",
    categorySlug: (id) => categoryById.get(id) ?? "",
  };
}

/** Real catalog product → Shop design card. Rating/review fields stay empty: the catalog has none. */
export function productToCatalogyCard(product: Product, lookups: CatalogLookups): ShopCatalogyProduct {
  return {
    id: product.id,
    slug: product.slug,
    title: product.title,
    brand: lookups.brandName(product.brandId),
    price: product.price.amount,
    compareAtPrice:
      product.compareAtPrice && product.compareAtPrice.amount > product.price.amount
        ? product.compareAtPrice.amount
        : undefined,
    imageUrl: product.imageUrl,
    imageAlt: product.imageAlt,
    badges: product.badges?.length ? product.badges : undefined,
    categorySlug: lookups.categorySlug(product.categoryId),
    availability: product.availability,
    availabilityLabel: availabilityLabel(product),
  };
}

export function productToElectronicsCard(product: Product, lookups: CatalogLookups): CategoryElectronicsProduct {
  const brand = lookups.brandName(product.brandId);
  return {
    id: product.id,
    slug: product.slug,
    title: product.title,
    subtitle: brand || undefined,
    price: product.price.amount,
    compareAtPrice:
      product.compareAtPrice && product.compareAtPrice.amount > product.price.amount
        ? product.compareAtPrice.amount
        : undefined,
    badge: product.badges?.[0],
    badgeTone: "highest",
    imageUrl: product.imageUrl,
    imageAlt: product.imageAlt,
    availability: product.availability,
    availabilityLabel: availabilityLabel(product),
  };
}

/** Text colour for a stock status on the design cards. */
export function availabilityTone(status?: AvailabilityStatus): string {
  switch (status) {
    case "in_stock":
      return "text-primary font-semibold";
    case "low_stock":
      return "text-secondary font-semibold";
    case "out_of_stock":
      return "text-error font-semibold";
    default:
      return "text-on-surface-variant";
  }
}

export function discountPercent(product: Product): number | null {
  const compare = product.compareAtPrice?.amount;
  if (!compare || compare <= product.price.amount) return null;
  return Math.round(((compare - product.price.amount) / compare) * 100);
}
