import type { Money } from "@/types/commerce";

export type CartLine = {
  id: string;
  productId: string;
  variantId: string;
  quantity: number;
  addedAt: string;
};

export type CartAddInput = {
  productId: string;
  variantId: string;
  quantity: number;
};

export type CartActionResult =
  | { ok: true; line: CartLine }
  | { ok: false; code: "missing_variant" | "unavailable" | "failed"; message: string };

export type CompareState = {
  productIds: string[];
  limit: number;
};

export type CartLineView = CartLine & {
  title: string;
  slug: string;
  variantLabel: string;
  sku: string;
  imageUrl: string;
  imageAlt: string;
  unitPrice: Money;
  availability: string;
};
