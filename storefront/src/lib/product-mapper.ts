import type { Product } from "@/types/catalog";
import type { ProductCardModel } from "@/types/commerce";

const liveAvailabilityLabel: Record<Product["availability"], string> = {
  in_stock: "In stock",
  low_stock: "Low stock",
  out_of_stock: "Out of stock",
  unknown: "Availability confirms at checkout",
};

const fixtureAvailabilityLabel: Record<Product["availability"], string> = {
  in_stock: "In stock (fixture)",
  low_stock: "Low stock (fixture)",
  out_of_stock: "Out of stock (fixture)",
  unknown: "Availability confirms at checkout",
};

/** Stock wording for a product; sample data is labelled so it never reads as live stock. */
export function availabilityLabel(product: Pick<Product, "availability" | "dataSource">): string {
  const labels = product.dataSource === "api" ? liveAvailabilityLabel : fixtureAvailabilityLabel;
  return labels[product.availability];
}

export function productToCardModel(product: Product): ProductCardModel {
  const primary =
    product.variants.find((v) => v.availability !== "out_of_stock") ?? product.variants[0];
  return {
    id: product.id,
    slug: product.slug,
    title: product.title,
    brand: undefined, // filled by caller when brand map available
    imageUrl: product.imageUrl,
    imageAlt: product.imageAlt,
    price: product.price,
    compareAtPrice: product.compareAtPrice,
    badges: product.badges,
    availability: product.availability,
    availabilityLabel: availabilityLabel(product),
    defaultVariantId: primary?.id,
  };
}
