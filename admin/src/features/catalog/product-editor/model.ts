import { toMinor } from "@/lib/api-list";
import type { CatalogAttribute, CatalogProduct, CatalogVariant } from "@/services/catalog";

export const MAX_GENERATED_VARIANTS = 100;
export const MAX_TAGS = 30;

export type ProductFormState = {
  name: string;
  slug: string;
  summary: string;
  description: string;
  brand_id: string;
  category_id: string;
  additional_category_ids: string[];
  product_type: string;
  visibility: string;
  is_featured: boolean;
  search_visibility: boolean;
  tax_class: string;
  shipping_class: string;
  package_weight_grams: string;
  length_mm: string;
  width_mm: string;
  height_mm: string;
  is_fragile: boolean;
  warranty_months: string;
  warranty_text: string;
  low_stock_threshold: string;
  seo_title: string;
  seo_description: string;
  seo_keywords: string;
  tags: string[];
  canonical_url: string;
  og_image_path: string;
  ai_recommendation_eligible: boolean;
  ai_content_status: string;
};

export type OptionValue = {
  attribute_id: number;
  attribute_option_id: number | null;
  value_text: string | null;
};

export type VariantRow = {
  /** Stable client key: `v-{id}` for persisted variants, `new-…` for drafts. */
  key: string;
  id: number | null;
  sku: string;
  name: string;
  barcode: string;
  status: string;
  is_default: boolean;
  regular: string;
  sale: string;
  cost: string;
  sale_starts_at: string;
  sale_ends_at: string;
  weight: string;
  options: OptionValue[];
  /** Available stock reported by inventory (persisted variants only). */
  stockAvailable: number | null;
  /** Opening quantity for new variants, signed adjustment for persisted ones. Posted via inventory adjustments. */
  stockQty: string;
};

export type ProductAttributeValue = OptionValue;

export type EditorIssue = { section: EditorSectionId; message: string; field?: string };

export type EditorSectionId =
  | "info"
  | "images"
  | "pricing"
  | "variants"
  | "description"
  | "attributes"
  | "shipping"
  | "advanced"
  | "status"
  | "category"
  | "seo";

export function emptyForm(): ProductFormState {
  return {
    name: "",
    slug: "",
    summary: "",
    description: "",
    brand_id: "",
    category_id: "",
    additional_category_ids: [],
    product_type: "simple",
    visibility: "catalog",
    is_featured: false,
    search_visibility: true,
    tax_class: "",
    shipping_class: "",
    package_weight_grams: "",
    length_mm: "",
    width_mm: "",
    height_mm: "",
    is_fragile: false,
    warranty_months: "",
    warranty_text: "",
    low_stock_threshold: "",
    seo_title: "",
    seo_description: "",
    seo_keywords: "",
    tags: [],
    canonical_url: "",
    og_image_path: "",
    ai_recommendation_eligible: true,
    ai_content_status: "none",
  };
}

const str = (v: number | null | undefined) => (v != null ? String(v) : "");

export function productToForm(p: CatalogProduct): ProductFormState {
  return {
    name: p.name ?? "",
    slug: p.slug ?? "",
    summary: p.summary ?? "",
    description: p.description ?? "",
    brand_id: p.brand_id ? String(p.brand_id) : "",
    category_id: p.category_id ? String(p.category_id) : "",
    additional_category_ids: (p.additional_category_ids ?? p.additional_categories?.map((c) => c.id) ?? []).map(String),
    product_type: p.product_type ?? "simple",
    visibility: p.visibility ?? "catalog",
    is_featured: Boolean(p.is_featured),
    search_visibility: p.search_visibility !== false,
    tax_class: p.tax_class ?? "",
    shipping_class: p.shipping_class ?? "",
    package_weight_grams: str(p.package_weight_grams),
    length_mm: str(p.length_mm),
    width_mm: str(p.width_mm),
    height_mm: str(p.height_mm),
    is_fragile: Boolean(p.is_fragile),
    warranty_months: str(p.warranty_months),
    warranty_text: p.warranty_text ?? "",
    low_stock_threshold: str(p.low_stock_threshold),
    seo_title: p.seo_title ?? "",
    seo_description: p.seo_description ?? "",
    seo_keywords: p.seo_keywords ?? "",
    tags: Array.isArray(p.tags) ? p.tags : [],
    canonical_url: p.canonical_url ?? "",
    og_image_path: p.og_image_path ?? "",
    ai_recommendation_eligible: p.ai_recommendation_eligible !== false,
    ai_content_status: p.ai_content_status ?? "none",
  };
}

let draftSeq = 0;
export function newVariantKey(): string {
  draftSeq += 1;
  return `new-${Date.now().toString(36)}-${draftSeq}`;
}

export function emptyVariantRow(overrides: Partial<VariantRow> = {}): VariantRow {
  return {
    key: newVariantKey(),
    id: null,
    sku: "",
    name: "Default",
    barcode: "",
    status: "active",
    is_default: false,
    regular: "",
    sale: "",
    cost: "",
    sale_starts_at: "",
    sale_ends_at: "",
    weight: "",
    options: [],
    stockAvailable: null,
    stockQty: "",
    ...overrides,
  };
}

const major = (minor: number | null | undefined) => (minor != null ? String(minor / 100) : "");

/**
 * Storage model: `price_amount_minor` is what the customer pays; `compare_at_amount_minor`
 * is the struck-through price. The editor presents that as Regular + Sale.
 */
export function splitPrice(priceMinor: number, compareMinor: number | null | undefined): { regular: string; sale: string } {
  if (compareMinor != null && compareMinor > priceMinor) {
    return { regular: major(compareMinor), sale: major(priceMinor) };
  }
  return { regular: major(priceMinor), sale: "" };
}

export function joinPrice(regular: string, sale: string): { price_amount_minor: number; compare_at_amount_minor: number | null } {
  const reg = toMinor(regular || "0");
  const s = sale.trim() ? toMinor(sale) : null;
  if (s != null && s < reg) return { price_amount_minor: s, compare_at_amount_minor: reg };
  return { price_amount_minor: reg, compare_at_amount_minor: null };
}

export function variantToRow(
  v: CatalogVariant,
  options: OptionValue[],
  stockAvailable: number | null,
): VariantRow {
  const priceMinor = v.price_amount_minor ?? v.price?.amount_minor ?? 0;
  const compare = v.compare_at_amount_minor ?? v.price?.compare_at_amount_minor ?? null;
  const { regular, sale } = splitPrice(priceMinor, compare);
  return {
    key: `v-${v.id}`,
    id: v.id,
    sku: v.sku ?? "",
    name: v.name ?? "",
    barcode: v.barcode ?? "",
    status: v.status ?? "active",
    is_default: Boolean(v.is_default),
    regular,
    sale,
    cost: major(v.cost_amount_minor),
    sale_starts_at: (v.sale_starts_at ?? "").slice(0, 16),
    sale_ends_at: (v.sale_ends_at ?? "").slice(0, 16),
    weight: str(v.weight_grams),
    options,
    stockAvailable,
    stockQty: "",
  };
}

export function numOrNull(v: string): number | null {
  const t = v.trim();
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? Math.round(n) : null;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function optionSignature(options: OptionValue[]): string {
  return options
    .filter((o) => o.attribute_option_id != null || (o.value_text ?? "").trim())
    .map((o) => `${o.attribute_id}:${o.attribute_option_id ?? `t:${(o.value_text ?? "").trim().toLowerCase()}`}`)
    .sort()
    .join("|");
}

export type VariantAxis = { attribute_id: number; option_ids: number[] };

export function optionLabel(attributes: CatalogAttribute[], o: OptionValue): string {
  const attr = attributes.find((a) => a.id === o.attribute_id);
  if (o.attribute_option_id != null) {
    return attr?.options?.find((x) => x.id === o.attribute_option_id)?.label ?? `#${o.attribute_option_id}`;
  }
  return o.value_text ?? "";
}

export function countCombinations(axes: VariantAxis[]): number {
  const active = axes.filter((a) => a.option_ids.length > 0);
  if (active.length === 0) return 0;
  return active.reduce((n, a) => n * a.option_ids.length, 1);
}

/**
 * Cartesian product of the selected axis values, skipping combinations that already exist.
 * Refuses to generate more than MAX_GENERATED_VARIANTS rows in one go.
 */
export function generateCombinations(
  axes: VariantAxis[],
  attributes: CatalogAttribute[],
  existing: VariantRow[],
  defaults: { skuBase: string; regular: string; sale: string; cost: string; weight: string },
): { rows: VariantRow[]; skipped: number; error?: string } {
  const active = axes.filter((a) => a.option_ids.length > 0);
  if (active.length === 0) return { rows: [], skipped: 0, error: "Choose at least one value for a variant option." };
  const total = countCombinations(active);
  if (total > MAX_GENERATED_VARIANTS) {
    return {
      rows: [],
      skipped: 0,
      error: `That would create ${total} variants. Reduce the selected values to ${MAX_GENERATED_VARIANTS} combinations or fewer.`,
    };
  }

  let combos: OptionValue[][] = [[]];
  for (const axis of active) {
    const next: OptionValue[][] = [];
    for (const combo of combos) {
      for (const optionId of axis.option_ids) {
        next.push([...combo, { attribute_id: axis.attribute_id, attribute_option_id: optionId, value_text: null }]);
      }
    }
    combos = next;
  }

  const taken = new Set(existing.map((r) => optionSignature(r.options)).filter(Boolean));
  const takenSkus = new Set(existing.map((r) => r.sku.trim().toUpperCase()).filter(Boolean));
  const base = (defaults.skuBase.trim() || "SKU").toUpperCase().replace(/[^A-Z0-9-]+/g, "-");
  const rows: VariantRow[] = [];
  let skipped = 0;
  for (const combo of combos) {
    const sig = optionSignature(combo);
    if (taken.has(sig)) {
      skipped += 1;
      continue;
    }
    taken.add(sig);
    const labels = combo.map((o) => optionLabel(attributes, o));
    let sku = `${base}-${labels.map((l) => l.toUpperCase().replace(/[^A-Z0-9]+/g, "")).join("-")}`.slice(0, 64);
    let n = 2;
    while (takenSkus.has(sku)) {
      sku = `${sku.slice(0, 60)}-${n}`;
      n += 1;
    }
    takenSkus.add(sku);
    rows.push(
      emptyVariantRow({
        sku,
        name: labels.join(" / "),
        regular: defaults.regular,
        sale: defaults.sale,
        cost: defaults.cost,
        weight: defaults.weight,
        options: combo,
      }),
    );
  }
  return { rows, skipped };
}

/** Axes implied by persisted variant option values (for edit hydration). */
export function axesFromRows(rows: VariantRow[]): VariantAxis[] {
  const map = new Map<number, Set<number>>();
  for (const row of rows) {
    for (const o of row.options) {
      if (o.attribute_option_id == null) continue;
      if (!map.has(o.attribute_id)) map.set(o.attribute_id, new Set());
      map.get(o.attribute_id)!.add(o.attribute_option_id);
    }
  }
  return Array.from(map.entries()).map(([attribute_id, ids]) => ({ attribute_id, option_ids: Array.from(ids) }));
}

function isMoney(v: string): boolean {
  return v.trim() !== "" && Number.isFinite(Number(v)) && Number(v) >= 0;
}

export function validateEditor(input: {
  form: ProductFormState;
  rows: VariantRow[];
  isCreate: boolean;
  warehouseId: string;
  canManageStock: boolean;
}): EditorIssue[] {
  const { form, rows, isCreate, warehouseId, canManageStock } = input;
  const issues: EditorIssue[] = [];
  const variable = form.product_type === "variable";
  const priceSection: EditorSectionId = variable ? "variants" : "pricing";

  if (!form.name.trim()) issues.push({ section: "info", field: "name", message: "Product name is required." });
  const slug = form.slug.trim() || (isCreate ? slugify(form.name) : "");
  if (!slug) issues.push({ section: "info", field: "slug", message: "Slug is required." });
  else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(slug)) {
    issues.push({ section: "info", field: "slug", message: "Slug may only contain letters, numbers and dashes." });
  }

  if (rows.length === 0) {
    issues.push({
      section: priceSection,
      message: variable ? "Generate or add at least one variant." : "Pricing is required.",
    });
  }

  const skuCounts = new Map<string, number>();
  for (const r of rows) {
    const k = r.sku.trim().toUpperCase();
    if (k) skuCounts.set(k, (skuCounts.get(k) ?? 0) + 1);
  }
  const sigCounts = new Map<string, number>();
  for (const r of rows) {
    const sig = optionSignature(r.options);
    if (sig) sigCounts.set(sig, (sigCounts.get(sig) ?? 0) + 1);
  }

  rows.forEach((r, i) => {
    const label = variable ? `Variant ${r.name || i + 1}` : "Product";
    if (!r.sku.trim()) issues.push({ section: priceSection, field: `${r.key}.sku`, message: `${label}: SKU is required.` });
    else if ((skuCounts.get(r.sku.trim().toUpperCase()) ?? 0) > 1) {
      issues.push({ section: priceSection, field: `${r.key}.sku`, message: `${label}: SKU ${r.sku.trim().toUpperCase()} is used more than once.` });
    }
    if (variable && !r.name.trim()) issues.push({ section: priceSection, field: `${r.key}.name`, message: `${label}: name is required.` });
    if (!isMoney(r.regular)) issues.push({ section: priceSection, field: `${r.key}.regular`, message: `${label}: regular price is required.` });
    if (r.sale.trim()) {
      if (!isMoney(r.sale)) issues.push({ section: priceSection, field: `${r.key}.sale`, message: `${label}: sale price must be a number.` });
      else if (isMoney(r.regular) && Number(r.sale) >= Number(r.regular)) {
        issues.push({ section: priceSection, field: `${r.key}.sale`, message: `${label}: sale price must be lower than the regular price.` });
      }
    }
    if (r.cost.trim() && !isMoney(r.cost)) issues.push({ section: priceSection, field: `${r.key}.cost`, message: `${label}: cost must be a positive number.` });
    if (r.sale_starts_at && r.sale_ends_at && r.sale_ends_at < r.sale_starts_at) {
      issues.push({ section: priceSection, field: `${r.key}.sale_ends_at`, message: `${label}: sale end must be after sale start.` });
    }
    if (r.weight.trim() && (!Number.isFinite(Number(r.weight)) || Number(r.weight) < 0)) {
      issues.push({ section: priceSection, field: `${r.key}.weight`, message: `${label}: weight must be a positive number.` });
    }
    const sig = optionSignature(r.options);
    if (sig && (sigCounts.get(sig) ?? 0) > 1) {
      issues.push({ section: priceSection, field: `${r.key}.options`, message: `${label}: another variant has the same option combination.` });
    }
    const qty = r.stockQty.trim();
    if (qty) {
      const n = Number(qty);
      if (!Number.isInteger(n)) issues.push({ section: priceSection, field: `${r.key}.stock`, message: `${label}: stock must be a whole number.` });
      else if (r.id == null && n < 0) issues.push({ section: priceSection, field: `${r.key}.stock`, message: `${label}: opening stock cannot be negative.` });
      else if (n !== 0 && !canManageStock) issues.push({ section: priceSection, message: "You do not have permission to change stock (inventory.manage)." });
      else if (n !== 0 && !warehouseId) issues.push({ section: priceSection, field: "warehouse", message: "Choose a warehouse for the stock quantities you entered." });
      else if (r.id != null && r.stockAvailable != null && r.stockAvailable + n < 0) {
        issues.push({ section: priceSection, field: `${r.key}.stock`, message: `${label}: adjustment would take available stock below zero.` });
      }
    }
  });

  if (form.tags.length > MAX_TAGS) issues.push({ section: "category", message: `Use at most ${MAX_TAGS} tags.` });
  if (form.seo_title.length > 255) issues.push({ section: "seo", message: "Meta title must be 255 characters or fewer." });
  if (form.seo_description.length > 512) issues.push({ section: "seo", message: "Meta description must be 512 characters or fewer." });
  if (form.summary.length > 1000) issues.push({ section: "info", message: "Short description must be 1000 characters or fewer." });
  if (form.canonical_url.trim() && !/^https?:\/\/\S+$/i.test(form.canonical_url.trim())) {
    issues.push({ section: "seo", message: "Canonical URL must be an absolute http(s) URL." });
  }

  // De-duplicate identical messages (e.g. permission warning per row).
  const seen = new Set<string>();
  return issues.filter((i) => (seen.has(i.message) ? false : (seen.add(i.message), true)));
}

export function buildProductFields(form: ProductFormState, isCreate: boolean) {
  const slug = form.slug.trim() || (isCreate ? slugify(form.name) : "");
  return {
    name: form.name.trim(),
    slug: slug || undefined,
    summary: form.summary || null,
    description: form.description || null,
    brand_id: form.brand_id ? Number(form.brand_id) : null,
    category_id: form.category_id ? Number(form.category_id) : null,
    additional_category_ids: form.additional_category_ids.filter((id) => id !== form.category_id).map(Number),
    product_type: form.product_type,
    visibility: form.visibility,
    is_featured: form.is_featured,
    search_visibility: form.search_visibility,
    tax_class: form.tax_class || null,
    shipping_class: form.shipping_class || null,
    package_weight_grams: numOrNull(form.package_weight_grams),
    length_mm: numOrNull(form.length_mm),
    width_mm: numOrNull(form.width_mm),
    height_mm: numOrNull(form.height_mm),
    is_fragile: form.is_fragile,
    warranty_months: numOrNull(form.warranty_months),
    warranty_text: form.warranty_text || null,
    low_stock_threshold: numOrNull(form.low_stock_threshold),
    seo_title: form.seo_title || null,
    seo_description: form.seo_description || null,
    seo_keywords: form.seo_keywords || null,
    tags: form.tags,
    canonical_url: form.canonical_url.trim() || null,
    og_image_path: form.og_image_path || null,
    ai_recommendation_eligible: form.ai_recommendation_eligible,
    ai_content_status: form.ai_content_status,
  };
}

export function variantPayload(row: VariantRow, includeOptions: boolean) {
  return {
    sku: row.sku.trim(),
    name: row.name.trim() || row.sku.trim(),
    barcode: row.barcode.trim() || null,
    status: row.status,
    is_default: row.is_default,
    ...joinPrice(row.regular, row.sale),
    cost_amount_minor: row.cost.trim() ? toMinor(row.cost) : null,
    weight_grams: numOrNull(row.weight),
    sale_starts_at: row.sale_starts_at || null,
    sale_ends_at: row.sale_ends_at || null,
    ...(includeOptions
      ? {
          attribute_values: row.options
            .filter((o) => o.attribute_option_id != null || (o.value_text ?? "").trim())
            .map((o) => ({
              attribute_id: o.attribute_id,
              attribute_option_id: o.attribute_option_id,
              value_text: o.value_text,
            })),
        }
      : {}),
  };
}

export function productAttributePayload(values: ProductAttributeValue[]) {
  return values
    .filter((a) => a.attribute_id > 0 && (a.attribute_option_id != null || (a.value_text ?? "").trim()))
    .map((a) => ({
      attribute_id: a.attribute_id,
      attribute_option_id: a.attribute_option_id,
      value_text: a.attribute_option_id != null ? null : (a.value_text ?? "").trim(),
    }));
}

/** Ensures exactly one default variant. */
export function normalizeDefault(rows: VariantRow[]): VariantRow[] {
  if (rows.length === 0) return rows;
  const idx = Math.max(0, rows.findIndex((r) => r.is_default));
  return rows.map((r, i) => (r.is_default === (i === idx) ? r : { ...r, is_default: i === idx }));
}
