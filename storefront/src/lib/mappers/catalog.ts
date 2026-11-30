import { env } from "@/config/env";
import type { Money } from "@/types/commerce";
import type {
  AvailabilityStatus,
  Brand,
  Category,
  FilterFacet,
  Product,
  ProductVariant,
} from "@/types/catalog";
import type {
  BrandContract,
  CatalogFacetsContract,
  MoneyContract,
  ProductCardContract,
  ProductDetailContract,
  StockStatusContract,
} from "@/types/contracts";

export function moneyFromContract(price?: MoneyContract | null): Money {
  if (!price) return { amount: 0, currency: "BDT" };
  return {
    amount: Math.round((price.amount_minor ?? 0) / 100),
    currency: price.currency_code ?? "BDT",
  };
}

export function compareMoneyFromContract(price?: MoneyContract | null): Money | undefined {
  if (!price?.compare_at_amount_minor) return undefined;
  return {
    amount: Math.round(price.compare_at_amount_minor / 100),
    currency: price.currency_code ?? "BDT",
  };
}

function imageUrl(media?: { url?: string; path?: string } | null): string {
  return apiAssetUrl(media?.url || media?.path) || "/placeholders/product.svg";
}

/** Storage files are served by the configured API origin, even when a stored URL names another host. */
export function apiAssetUrl(path?: string | null): string | undefined {
  if (!path) return undefined;
  const origin = env.apiOrigin.replace(/\/$/, "");
  if (/^https?:\/\//.test(path)) {
    try {
      const parsed = new URL(path);
      if (parsed.pathname.startsWith("/storage/")) {
        return `${origin}${parsed.pathname}${parsed.search}`;
      }
    } catch {
      return path;
    }
    return path;
  }
  if (path.startsWith("/storage/")) return `${origin}${path}`;
  if (path.startsWith("/")) return path;
  return `${origin}/storage/${path}`;
}

/** Missing status means the API did not compute stock; never guess. */
function stockStatus(value?: StockStatusContract | null): AvailabilityStatus {
  return value ?? "unknown";
}

/** Map Laravel product card → storefront Product. Only the default variant is known on cards. */
export function mapProductCard(card: ProductCardContract): Product {
  const price = moneyFromContract(card.price);
  const compareAtPrice = compareMoneyFromContract(card.price);
  const defaultVariant = card.default_variant;
  const variant: ProductVariant = {
    id: String(defaultVariant?.id ?? card.id),
    sku: defaultVariant?.sku || `SKU-${card.id}`,
    label: defaultVariant?.name || "Default",
    price,
    compareAtPrice,
    availability: stockStatus(defaultVariant?.availability ?? card.availability),
  };
  const alt = card.primary_image?.alt_text || card.primary_image?.alt || card.name;

  return {
    id: String(card.id),
    slug: card.slug,
    title: card.name,
    brandId: card.brand ? String(card.brand.id) : "",
    categoryId: card.category ? String(card.category.id) : "",
    brandName: card.brand?.name,
    brandSlug: card.brand?.slug,
    categoryTitle: card.category?.name,
    categorySlug: card.category?.slug,
    description: card.summary ?? undefined,
    price,
    compareAtPrice,
    availability: stockStatus(card.availability),
    imageUrl: imageUrl(card.primary_image),
    imageAlt: alt,
    gallery: card.primary_image ? [{ url: imageUrl(card.primary_image), alt }] : [],
    attributes: [],
    variants: [variant],
    variantCount: card.variant_count ?? undefined,
    dataSource: "api",
    badges: card.is_featured ? ["Featured"] : undefined,
    createdAt: card.published_at ?? new Date(0).toISOString(),
    relatedProductIds: [],
  };
}

type AttributeRow = NonNullable<ProductDetailContract["attributes"]>[number];

function attributeKey(a: AttributeRow): string {
  return a.code || a.name || "attr";
}

/**
 * Product-level rows are listed as-is; variant option rows (Color = Black, White…) are
 * merged into one line per attribute so the specs table does not repeat per variant.
 */
export function aggregateDetailAttributes(rows: AttributeRow[] = []) {
  const valid = rows.filter((a) => (a.code || a.name) && a.value);
  const productLevelKeys = new Set(valid.filter((r) => !r.product_variant_id).map(attributeKey));
  const result = new Map<string, { key: string; label: string; values: string[] }>();
  for (const a of valid) {
    const key = attributeKey(a);
    if (a.product_variant_id && productLevelKeys.has(key)) continue;
    const entry = result.get(key) ?? { key, label: a.name || a.code || "Attribute", values: [] };
    if (!entry.values.includes(a.value!)) entry.values.push(a.value!);
    result.set(key, entry);
  }
  return Array.from(result.values()).map((e) => ({ key: e.key, label: e.label, value: e.values.join(", ") }));
}

export function mapProductDetail(detail: ProductDetailContract): Product {
  const base = mapProductCard(detail);
  const variants: ProductVariant[] =
    detail.variants?.map((v) => {
      const options = (detail.attributes ?? [])
        .filter((a) => a.product_variant_id === v.id && a.value)
        .map((a) => ({ key: attributeKey(a), label: a.name || a.code || "Option", value: a.value! }));
      const image = detail.media?.find((m) => m.product_variant_id === v.id);
      const catalogPrice = moneyFromContract(v.price ?? detail.price);
      const b2b = v.b2b_pricing;
      const b2bPrice =
        b2b && typeof b2b.unit_price_amount_minor === "number"
          ? {
              amount: Math.round(b2b.unit_price_amount_minor / 100),
              currency: b2b.currency_code ?? catalogPrice.currency,
            }
          : null;
      return {
        id: String(v.id),
        sku: v.sku ?? `SKU-${v.id}`,
        label: v.name ?? "Variant",
        price: b2bPrice ?? catalogPrice,
        compareAtPrice: b2bPrice
          ? catalogPrice
          : compareMoneyFromContract(v.price ?? detail.price),
        availability: stockStatus(v.availability),
        ...(b2bPrice
          ? {
              pricingSource: (b2b.pricing_source as "contract" | "price_list") || "contract",
              catalogPrice,
            }
          : {}),
        ...(options.length ? { attributes: options } : {}),
        ...(image ? { imageUrl: imageUrl(image) } : {}),
      };
    }) ?? base.variants;

  const specAttributes =
    detail.specifications
      ?.filter((s): s is typeof s & { label: string } => Boolean(s.label))
      .map((s, idx) => ({
        key: `spec_${idx}_${s.label.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
        label: s.group_name ? `${s.group_name} · ${s.label}` : s.label,
        value: s.value ?? "",
      })) ?? [];

  const detailAttributes = aggregateDetailAttributes(detail.attributes);

  const defaultMapped =
    variants.find((v) => detail.variants?.find((raw) => String(raw.id) === v.id && raw.is_default)) ??
    variants[0];

  return {
    ...base,
    price: defaultMapped?.price ?? base.price,
    compareAtPrice: defaultMapped?.compareAtPrice ?? base.compareAtPrice,
    badges: [
      ...(base.badges ?? []),
      ...(defaultMapped?.pricingSource && defaultMapped.pricingSource !== "catalog"
        ? ["Corporate price"]
        : []),
    ],
    description: detail.description ?? base.description,
    gallery:
      detail.media?.map((m) => ({
        url: imageUrl(m),
        alt: m.alt_text || m.alt || detail.name,
      })) ?? base.gallery,
    attributes: [...detailAttributes, ...specAttributes],
    variants: variants.length ? variants : base.variants,
    variantCount: variants.length || base.variantCount,
    benefits: detail.specifications
      ?.slice(0, 6)
      .map((s) => [s.label, s.value].filter(Boolean).join(": "))
      .filter(Boolean),
    relatedProductIds: (detail.related_product_ids ?? []).map(String),
    seoTitle: detail.seo?.title ?? undefined,
    seoDescription: detail.seo?.description ?? undefined,
    canonicalUrl: detail.seo?.canonical_url ?? undefined,
  };
}

export function mapCategory(row: {
  id: number;
  slug: string;
  name: string;
  description?: string | null;
  parent_id?: number | null;
  image_path?: string | null;
  show_on_homepage?: boolean;
  sort_order?: number;
}): Category {
  const imageUrl = apiAssetUrl(row.image_path);

  return {
    id: String(row.id),
    slug: row.slug,
    title: row.name,
    description: row.description ?? undefined,
    imageUrl,
    imageAlt: row.name,
    parentId: row.parent_id != null ? String(row.parent_id) : null,
    showOnHomepage: row.show_on_homepage,
    sortOrder: row.sort_order,
    attributeSchema: [],
  };
}

export function mapBrand(row: BrandContract): Brand {
  const logo = apiAssetUrl(row.logo_url);
  return {
    id: String(row.id),
    slug: row.slug,
    name: row.name,
    description: row.description ?? undefined,
    ...(logo ? { imageUrl: logo, imageAlt: `${row.name} logo` } : {}),
    ...(row.website_url ? { websiteUrl: row.website_url } : {}),
    ...(typeof row.products_count === "number" ? { productCount: row.products_count } : {}),
  };
}

export function mapFacets(facets: CatalogFacetsContract): FilterFacet[] {
  const result: FilterFacet[] = [];
  if (facets.categories?.length) {
    result.push({
      key: "category",
      label: "Category",
      type: "enum",
      options: facets.categories.map((c) => ({ value: c.slug, label: c.name, count: c.count })),
    });
  }
  if (facets.brands?.length) {
    result.push({
      key: "brand",
      label: "Brand",
      type: "enum",
      options: facets.brands.map((b) => ({ value: b.slug, label: b.name, count: b.count })),
    });
  }
  if (facets.availability?.length) {
    result.push({
      key: "availability",
      label: "Availability",
      type: "availability",
      options: facets.availability.map((a) => ({
        value: a.value,
        label: AVAILABILITY_LABELS[a.value],
        count: a.count,
      })),
    });
  }
  if (facets.price && facets.price.min_minor != null && facets.price.max_minor != null) {
    result.push({
      key: "price",
      label: `Price (${facets.price.currency_code ?? "BDT"})`,
      type: "range",
      min: Math.floor(facets.price.min_minor / 100),
      max: Math.ceil(facets.price.max_minor / 100),
    });
  }
  for (const attribute of facets.attributes ?? []) {
    if (!attribute.options.length) continue;
    result.push({
      key: `attr.${attribute.code}`,
      label: attribute.name,
      type: "enum",
      options: attribute.options.map((o) => ({ value: o.value, label: o.label, count: o.count })),
    });
  }
  return result;
}

const AVAILABILITY_LABELS: Record<StockStatusContract, string> = {
  in_stock: "In stock",
  low_stock: "Low stock",
  out_of_stock: "Out of stock",
};
