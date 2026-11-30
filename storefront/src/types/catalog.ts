import type { Money } from "@/types/commerce";

export type AvailabilityStatus =
  | "in_stock"
  | "low_stock"
  | "out_of_stock"
  | "unknown";

export type ProductAttribute = {
  key: string;
  label: string;
  value: string;
};

export type AttributeSchemaOption = {
  value: string;
  label: string;
};

export type AttributeSchemaField = {
  key: string;
  label: string;
  type: "enum" | "boolean";
  options?: AttributeSchemaOption[];
};

export type Category = {
  id: string;
  slug: string;
  title: string;
  description?: string;
  imageUrl?: string;
  imageAlt?: string;
  parentId?: string | null;
  showOnHomepage?: boolean;
  sortOrder?: number;
  attributeSchema: AttributeSchemaField[];
};

export type Brand = {
  id: string;
  slug: string;
  name: string;
  description?: string;
  imageUrl?: string;
  imageAlt?: string;
  websiteUrl?: string;
  /** Published, publicly listed products (API only). */
  productCount?: number;
};

export type ProductVariant = {
  id: string;
  sku: string;
  label: string;
  price: Money;
  compareAtPrice?: Money;
  availability: AvailabilityStatus;
  attributes?: ProductAttribute[];
  imageUrl?: string;
  /** Present when an eligible B2B buyer receives corporate unit pricing. */
  pricingSource?: "catalog" | "contract" | "price_list";
  /** Catalog list price retained for comparison when B2B pricing applies. */
  catalogPrice?: Money;
};

export type ProductMedia = {
  url: string;
  alt: string;
};

export type ProductFaq = {
  id: string;
  question: string;
  answer: string;
};

export type ProductReview = {
  id: string;
  author: string;
  body: string;
  createdAt: string;
  /** Only render when catalog/API provides it — never invent */
  rating?: number;
};

export type ProductPolicies = {
  shipping?: string;
  returns?: string;
  /** Provenance — UI must not present as live carrier status */
  source: "fixture" | "cms" | "api";
};

export type Product = {
  id: string;
  slug: string;
  title: string;
  description?: string;
  brandId: string;
  categoryId: string;
  /** Names from the product payload, used when the separate list lookup is empty. */
  brandName?: string;
  brandSlug?: string;
  categoryTitle?: string;
  categorySlug?: string;
  imageUrl: string;
  imageAlt: string;
  gallery?: ProductMedia[];
  benefits?: string[];
  faqs?: ProductFaq[];
  reviews?: ProductReview[];
  policies?: ProductPolicies;
  relatedProductIds?: string[];
  /** Default display price from primary variant */
  price: Money;
  compareAtPrice?: Money;
  availability: AvailabilityStatus;
  badges?: string[];
  attributes: ProductAttribute[];
  variants: ProductVariant[];
  /** Active variants in the catalog; listing cards carry only the default one. */
  variantCount?: number;
  /** "api" when mapped from Laravel; absent for local fixtures. */
  dataSource?: "api";
  /** ISO date string for newest sort — fixture/API provided */
  createdAt: string;
  /** Optional SEO overrides from catalog API */
  seoTitle?: string;
  seoDescription?: string;
  canonicalUrl?: string;
};

export type FilterFacetType = "enum" | "boolean" | "range" | "availability";

export type FilterFacetOption = {
  value: string;
  label: string;
  count?: number;
};

export type FilterFacet = {
  key: string;
  label: string;
  type: FilterFacetType;
  options?: FilterFacetOption[];
  min?: number;
  max?: number;
};

export type ListingSort =
  | "relevance"
  | "price_asc"
  | "price_desc"
  | "newest"
  | "featured"
  /** Fixture merchandising rank until sales analytics API exists */
  | "best_selling";

export type ListingQuery = {
  q?: string;
  category?: string;
  brand?: string[];
  availability?: AvailabilityStatus[];
  minPrice?: number;
  maxPrice?: number;
  /** Category-schema attributes, e.g. { connectivity: ["bluetooth"] } */
  attributes?: Record<string, string[]>;
  /** Catalog is_featured filter when API supports it */
  featured?: boolean;
  /** Only products with an active variant priced below its compare-at price (deals). */
  onSale?: boolean;
  sort: ListingSort;
  page: number;
  pageSize: number;
};

export type PaginatedProductResponse = {
  source: "fixture" | "api";
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
  facets: FilterFacet[];
  query: ListingQuery;
};

export type ListingContext =
  | { kind: "shop" }
  | { kind: "category"; category: Category }
  | { kind: "brand"; brand: Brand };
