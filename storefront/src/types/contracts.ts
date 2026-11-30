/**
 * Shared Laravel API contracts for Phase 28 integration.
 * Frontends map these into UI models; never invent money/stock fields.
 */

export type ApiEnvelope<T> = {
  data: T;
  meta?: Record<string, unknown>;
  links?: Record<string, unknown>;
};

export type MoneyContract = {
  amount_minor: number;
  currency_code: string;
  formatted?: string;
  compare_at_amount_minor?: number | null;
  compare_at_formatted?: string | null;
};

/** Public stock is a status only — the API never exposes quantities to shoppers. */
export type StockStatusContract = "in_stock" | "low_stock" | "out_of_stock";

export type ProductCardContract = {
  id: number;
  name: string;
  slug: string;
  summary?: string | null;
  is_featured?: boolean;
  brand?: { id: number; name: string; slug: string } | null;
  category?: { id: number; name: string; slug: string } | null;
  price: MoneyContract;
  availability?: StockStatusContract;
  variant_count?: number;
  default_variant?: {
    id: number;
    sku?: string | null;
    name?: string | null;
    availability?: StockStatusContract | null;
  } | null;
  primary_image?: { url?: string; path?: string; alt?: string | null; alt_text?: string | null } | null;
  published_at?: string | null;
};

export type CatalogFacetsContract = {
  categories?: Array<{ id: number; name: string; slug: string; parent_id?: number | null; count: number }>;
  brands?: Array<{ id: number; name: string; slug: string; count: number }>;
  price?: { min_minor: number | null; max_minor: number | null; currency_code?: string };
  availability?: Array<{ value: StockStatusContract; count: number }>;
  attributes?: Array<{
    code: string;
    name: string;
    type?: string;
    options: Array<{ value: string; label: string; count: number }>;
  }>;
};

export type BrandContract = {
  id: number;
  slug: string;
  name: string;
  description?: string | null;
  logo_url?: string | null;
  website_url?: string | null;
  products_count?: number | null;
};

export type ProductDetailContract = ProductCardContract & {
  description?: string | null;
  seo?: {
    title?: string | null;
    description?: string | null;
    keywords?: string | null;
    canonical_url?: string | null;
    og_image_path?: string | null;
  };
  variants?: Array<{
    id: number;
    sku?: string;
    name?: string;
    price?: MoneyContract;
    price_amount_minor?: number;
    is_default?: boolean;
    availability?: StockStatusContract;
    b2b_pricing?: {
      unit_price_amount_minor: number;
      pricing_source?: string;
      currency_code?: string;
      company_id?: number;
    } | null;
  }>;
  media?: Array<{
    url?: string;
    path?: string;
    alt?: string | null;
    alt_text?: string | null;
    is_primary?: boolean;
    product_variant_id?: number | null;
  }>;
  tags?: string[];
  specifications?: Array<{ group_name?: string; label?: string; value?: string }>;
  attributes?: Array<{
    code?: string | null;
    name?: string | null;
    value?: string | null;
    product_variant_id?: number | null;
  }>;
  related_product_ids?: number[];
  upsell_product_ids?: number[];
  cross_sell_product_ids?: number[];
};

export type CartContract = {
  cart_token: string;
  status: string;
  currency_code: string;
  coupon_code?: string | null;
  items?: Array<{
    id: number;
    product_variant_id: number;
    sku?: string | null;
    name?: string | null;
    product_name?: string | null;
    product_slug?: string | null;
    image_url?: string | null;
    image_alt?: string | null;
    quantity: number;
    unit_price_amount_minor: number;
    line_total_amount_minor: number;
  }>;
  totals: {
    subtotal_amount_minor: number;
    discount_amount_minor: number;
    shipping_amount_minor: number;
    tax_amount_minor: number;
    total_amount_minor: number;
    currency_code: string;
  };
  warnings?: string[];
};

export type ApiErrorContract = {
  message: string;
  code?: string;
  errors?: Record<string, string[]>;
};
