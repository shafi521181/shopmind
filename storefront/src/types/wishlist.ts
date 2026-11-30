import type { AvailabilityStatus } from "@/types/catalog";
import type { Money } from "@/types/commerce";

export type WishlistItem = {
  id: string;
  productId: string;
  variantId?: string;
  addedAt: string;
  collectionId?: string;
};

export type WishlistCollection = {
  id: string;
  name: string;
};

export type WishlistItemView = WishlistItem & {
  title: string;
  slug: string;
  imageUrl: string;
  imageAlt: string;
  brand?: string;
  price: Money;
  compareAtPrice?: Money;
  availability: AvailabilityStatus;
  /** Verified vs price at add-time when recorded */
  priceChanged?: boolean;
  previousPrice?: Money;
  unavailable: boolean;
};

export type WishlistSnapshot = {
  source: "fixture" | "api";
  items: WishlistItemView[];
  collections: WishlistCollection[];
};
