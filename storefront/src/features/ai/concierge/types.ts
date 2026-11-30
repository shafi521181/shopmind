export type ConciergeVariant = {
  id: number;
  name: string;
  sku?: string;
  priceAmountMinor: number | null;
  currency: string;
  availability: string | null;
  matchesRequest: boolean;
};

export type ConciergeProduct = {
  id: number;
  title: string;
  slug: string | null;
  priceAmountMinor: number | null;
  compareAtAmountMinor: number | null;
  currency: string;
  availability: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  category: string | null;
  variants: ConciergeVariant[];
};

export type ConciergeComparison = {
  disclaimer: string;
  rows: Array<{ attribute: string; values: string[] }>;
};

export type ConciergeMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  products: ConciergeProduct[];
  comparison?: ConciergeComparison | null;
};

export type ConciergeProvider = {
  mode: "sandbox" | "openai";
  liveModelCalled: boolean;
  fallbackReason: string | null;
};
