export type Money = {
  amount: number;
  currency: string;
};

export type ProductCardModel = {
  id: string;
  slug: string;
  title: string;
  brand?: string;
  imageUrl: string;
  imageAlt: string;
  price: Money;
  compareAtPrice?: Money;
  rating?: number;
  reviewCount?: number;
  badges?: string[];
  availability?: "in_stock" | "low_stock" | "out_of_stock" | "unknown";
  availabilityLabel?: string;
  /** Default sellable variant id from catalog card/detail (required for live add-to-bag). */
  defaultVariantId?: string;
};

export type OrderSummaryLine = {
  id: string;
  label: string;
  amount: Money;
  emphasis?: "default" | "discount" | "total";
};
