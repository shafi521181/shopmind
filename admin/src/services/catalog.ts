import { apiClient, type ApiData } from "@/services/api-client";
import { uploadFormWithProgress } from "@/lib/upload";

export type CatalogProduct = {
  id: number;
  name: string;
  slug: string;
  status: string;
  product_type?: string;
  visibility?: string;
  sku?: string | null;
  barcode?: string | null;
  summary?: string | null;
  description?: string | null;
  brand_id?: number | null;
  category_id?: number | null;
  brand?: { id: number; name: string } | null;
  category?: { id: number; name: string } | null;
  additional_categories?: Array<{ id: number; name: string; slug?: string }>;
  additional_category_ids?: number[];
  default_price_amount_minor?: number | null;
  currency_code?: string;
  tax_class?: string | null;
  shipping_class?: string | null;
  package_weight_grams?: number | null;
  length_mm?: number | null;
  width_mm?: number | null;
  height_mm?: number | null;
  is_fragile?: boolean;
  warranty_months?: number | null;
  warranty_text?: string | null;
  low_stock_threshold?: number | null;
  seo_title?: string | null;
  seo_description?: string | null;
  seo_keywords?: string | null;
  tags?: string[];
  canonical_url?: string | null;
  og_image_path?: string | null;
  og_image_url?: string | null;
  search_visibility?: boolean;
  is_featured?: boolean;
  stock_available?: number | null;
  thumbnail?: CatalogMedia | null;
  variants?: CatalogVariant[];
  media?: CatalogMedia[];
  specifications?: Array<{
    id?: number;
    label: string;
    value: string;
    group_name?: string | null;
    sort_order?: number;
  }>;
  attribute_values?: Array<{
    id?: number;
    attribute_id: number;
    product_variant_id?: number | null;
    attribute_option_id?: number | null;
    value_text?: string | null;
    attribute?: { id: number; name: string; code?: string };
    option?: { id: number; label?: string; value?: string };
  }>;
  relations?: Array<{
    id?: number;
    relation_type: string;
    related_product_id: number;
    sort_order?: number;
    related_product?: { id: number; name: string; slug: string; status?: string } | null;
  }>;
  inventory_balances?: Array<{
    id: number;
    product_variant_id: number;
    warehouse_id?: number;
    warehouse?: { id: number; name: string; code?: string | null } | null;
    on_hand: number;
    reserved: number;
    available: number;
  }>;
  ai_description_draft?: string | null;
  ai_seo_draft?: string | null;
  ai_content_status?: string;
  ai_recommendation_eligible?: boolean;
  storefront_preview_path?: string;
  published_at?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type CatalogVariant = {
  id: number;
  sku: string;
  name: string;
  status: string;
  price_amount_minor: number;
  compare_at_amount_minor?: number | null;
  cost_amount_minor?: number | null;
  profit_margin_percent?: number | null;
  barcode?: string | null;
  is_default?: boolean;
  currency_code?: string;
  weight_grams?: number | null;
  package_weight_grams?: number | null;
  length_mm?: number | null;
  width_mm?: number | null;
  height_mm?: number | null;
  sale_starts_at?: string | null;
  sale_ends_at?: string | null;
  stock_available?: number | null;
  price?: {
    amount_minor?: number;
    currency_code?: string;
    compare_at_amount_minor?: number | null;
  };
};

export type CatalogMedia = {
  id: number;
  product_id?: number;
  product?: { id: number; name: string; slug: string; status: string } | null;
  path?: string;
  url?: string;
  original_filename?: string | null;
  mime?: string | null;
  size_bytes?: number | null;
  width?: number | null;
  height?: number | null;
  alt_text?: string | null;
  sort_order?: number;
  is_primary?: boolean;
  product_variant_id?: number | null;
  kind?: string;
  created_at?: string | null;
};

export type CatalogCategory = {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  image_path?: string | null;
  seo_title?: string | null;
  seo_description?: string | null;
  seo_keywords?: string | null;
  parent_id?: number | null;
  parent?: { id: number; name: string; slug: string } | null;
  is_active?: boolean;
  show_on_homepage?: boolean;
  sort_order?: number;
  status?: string;
  products_count?: number | null;
  attributes?: Array<{ id: number; name: string; code?: string; is_required?: boolean }>;
  specification_templates?: Array<{ id?: number; label: string; group_name?: string | null }>;
};

export type CatalogBrand = {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  logo_path?: string | null;
  website_url?: string | null;
  seo_title?: string | null;
  seo_description?: string | null;
  seo_keywords?: string | null;
  is_active?: boolean;
  products_count?: number | null;
  products?: Array<{ id: number; name: string; slug: string; status: string }>;
  updated_at?: string | null;
};

export type CatalogAttributeGroup = {
  id: number;
  code: string;
  name: string;
  sort_order?: number;
  is_active?: boolean;
  attributes_count?: number;
};

export type CatalogAttribute = {
  id: number;
  attribute_group_id?: number | null;
  name: string;
  code?: string;
  type?: string;
  input_type?: string | null;
  is_filterable?: boolean;
  is_variant_axis?: boolean;
  sort_order?: number;
  is_active?: boolean;
  product_values_count?: number | null;
  name_translations?: Translations | null;
  group?: { id: number; code: string; name: string } | null;
  options?: Array<{
    id?: number;
    value: string;
    label: string;
    label_translations?: Translations | null;
    sort_order?: number;
    is_active?: boolean;
  }>;
};

/** Non-English labels keyed by locale; English lives in the base name/label field. */
export type Translations = { bn?: string };

export type CatalogAttributeValue = {
  id: number;
  attribute_id: number;
  value: string;
  label: string;
  label_translations: Translations | null;
  sort_order: number;
  is_active: boolean;
  products_count: number | null;
  variants_count: number | null;
};

export type AttributeValuesPayload = {
  attribute: Pick<CatalogAttribute, "id" | "code" | "name" | "name_translations" | "type" | "is_variant_axis" | "is_active">;
  values: CatalogAttributeValue[];
};

export async function listProducts(
  params?: Record<string, string>,
  options?: { signal?: AbortSignal },
) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<CatalogProduct[]>>({
    path: `/staff/catalog/products${qs ? `?${qs}` : ""}`,
    signal: options?.signal,
  });
}

export async function productsSummary(
  params?: Record<string, string>,
  options?: { signal?: AbortSignal },
) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<
    ApiData<{ total: number; published: number; draft: number; archived: number }>
  >({
    path: `/staff/catalog/products/summary${qs ? `?${qs}` : ""}`,
    signal: options?.signal,
  });
}

export async function getProduct(id: number | string) {
  return apiClient<ApiData<CatalogProduct>>({ path: `/staff/catalog/products/${id}` });
}

export async function createProduct(body: Record<string, unknown>) {
  return apiClient<ApiData<CatalogProduct>>({
    path: "/staff/catalog/products",
    method: "POST",
    body,
  });
}

export async function updateProduct(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<CatalogProduct>>({
    path: `/staff/catalog/products/${id}`,
    method: "PATCH",
    body,
  });
}

export async function deleteProduct(id: number | string) {
  return apiClient<{ message?: string }>({
    path: `/staff/catalog/products/${id}`,
    method: "DELETE",
  });
}

export async function transitionProduct(id: number | string, status: string) {
  return apiClient<ApiData<CatalogProduct>>({
    path: `/staff/catalog/products/${id}/status`,
    method: "POST",
    body: { status },
  });
}

export async function createVariant(productId: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<CatalogVariant>>({
    path: `/staff/catalog/products/${productId}/variants`,
    method: "POST",
    body,
  });
}

export async function updateVariant(
  productId: number | string,
  variantId: number | string,
  body: Record<string, unknown>,
) {
  return apiClient<ApiData<CatalogVariant>>({
    path: `/staff/catalog/products/${productId}/variants/${variantId}`,
    method: "PATCH",
    body,
  });
}

export async function deleteVariant(productId: number | string, variantId: number | string) {
  return apiClient<{ message?: string }>({
    path: `/staff/catalog/products/${productId}/variants/${variantId}`,
    method: "DELETE",
  });
}

export async function uploadMedia(
  productId: number | string,
  file: File,
  options?: {
    altText?: string;
    isPrimary?: boolean;
    productVariantId?: number;
    onProgress?: (percent: number) => void;
  },
) {
  const form = new FormData();
  form.append("file", file);
  if (options?.altText) form.append("alt_text", options.altText);
  if (options?.isPrimary) form.append("is_primary", "1");
  if (options?.productVariantId != null) {
    form.append("product_variant_id", String(options.productVariantId));
  }
  return uploadFormWithProgress<ApiData<CatalogMedia>>(
    `/staff/catalog/products/${productId}/media`,
    form,
    options?.onProgress,
  );
}

/** Copy an existing library image (catalog product media or CMS asset) onto this product. */
export async function attachLibraryMedia(
  productId: number | string,
  body: {
    source: "catalog" | "cms";
    source_media_id: number;
    alt_text?: string | null;
    is_primary?: boolean;
    product_variant_id?: number | null;
  },
) {
  return apiClient<ApiData<CatalogMedia>>({
    path: `/staff/catalog/products/${productId}/media/attach`,
    method: "POST",
    body,
  });
}

export async function deleteMedia(productId: number | string, mediaId: number | string) {
  return apiClient<{ message?: string }>({
    path: `/staff/catalog/products/${productId}/media/${mediaId}`,
    method: "DELETE",
  });
}

export async function reorderMedia(
  productId: number | string,
  items: Array<{ id: number; sort_order?: number; is_primary?: boolean; alt_text?: string | null }>,
) {
  return apiClient<ApiData<CatalogMedia[]>>({
    path: `/staff/catalog/products/${productId}/media/reorder`,
    method: "PUT",
    body: { items },
  });
}

export async function listCatalogMedia(params?: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<CatalogMedia[]>>({
    path: `/staff/catalog/media${qs ? `?${qs}` : ""}`,
  });
}

export async function updateCatalogMedia(
  mediaId: number | string,
  body: { alt_text?: string | null; is_primary?: boolean; product_variant_id?: number | null },
) {
  return apiClient<ApiData<CatalogMedia>>({
    path: `/staff/catalog/media/${mediaId}`,
    method: "PATCH",
    body,
  });
}

export async function syncSpecifications(
  productId: number | string,
  specifications: Array<{ label: string; value: string; group_name?: string | null; sort_order?: number }>,
) {
  return apiClient<ApiData<CatalogProduct>>({
    path: `/staff/catalog/products/${productId}/specifications`,
    method: "PUT",
    body: { specifications },
  });
}

export async function syncAttributeValues(
  productId: number | string,
  attribute_values: Array<{
    attribute_id: number;
    product_variant_id?: number | null;
    attribute_option_id?: number | null;
    value_text?: string | null;
  }>,
) {
  return apiClient<ApiData<CatalogProduct>>({
    path: `/staff/catalog/products/${productId}/attribute-values`,
    method: "PUT",
    body: { attribute_values },
  });
}

export async function syncProductRelations(
  productId: number | string,
  relations: Array<{ related_product_id: number; relation_type: string; sort_order?: number }>,
) {
  return apiClient<ApiData<CatalogProduct>>({
    path: `/staff/catalog/products/${productId}/relations`,
    method: "PUT",
    body: { relations },
  });
}

export async function duplicateProduct(productId: number | string) {
  return apiClient<ApiData<CatalogProduct>>({
    path: `/staff/catalog/products/${productId}/duplicate`,
    method: "POST",
  });
}

export async function aiSuggestProduct(productId: number | string, kind: "description" | "seo") {
  return apiClient<
    ApiData<{
      available: boolean;
      provider: string;
      reason?: string;
      suggestion?: Record<string, unknown>;
      ai_content_status?: string;
    }>
  >({
    path: `/staff/catalog/products/${productId}/ai-suggest`,
    method: "POST",
    body: { kind },
  });
}

export function variantPriceMinor(v: CatalogVariant): number {
  return v.price_amount_minor ?? v.price?.amount_minor ?? 0;
}

export async function listCategories(
  params?: Record<string, string>,
  options?: { signal?: AbortSignal },
) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<CatalogCategory[]>>({
    path: `/staff/catalog/categories${qs ? `?${qs}` : ""}`,
    signal: options?.signal,
  });
}

export async function bulkCategoryVisibility(ids: number[], isActive: boolean) {
  return apiClient<ApiData<{ updated: number }>>({
    path: "/staff/catalog/categories/bulk-visibility",
    method: "POST",
    body: { ids, is_active: isActive },
  });
}

export async function syncCategoryAttributes(
  categoryId: number | string,
  attributes: Array<{ attribute_id: number; is_required?: boolean; sort_order?: number }>,
) {
  return apiClient<ApiData<CatalogCategory>>({
    path: `/staff/catalog/categories/${categoryId}/attributes`,
    method: "PUT",
    body: { attributes },
  });
}

export async function createCategory(body: Record<string, unknown>) {
  return apiClient<ApiData<CatalogCategory>>({
    path: "/staff/catalog/categories",
    method: "POST",
    body,
  });
}

export async function updateCategory(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<CatalogCategory>>({
    path: `/staff/catalog/categories/${id}`,
    method: "PATCH",
    body,
  });
}

export async function deleteCategory(id: number | string) {
  return apiClient<{ message?: string }>({
    path: `/staff/catalog/categories/${id}`,
    method: "DELETE",
  });
}

export async function listBrands(
  params?: Record<string, string>,
  options?: { signal?: AbortSignal },
) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<CatalogBrand[]>>({
    path: `/staff/catalog/brands${qs ? `?${qs}` : ""}`,
    signal: options?.signal,
  });
}

export async function createBrand(body: Record<string, unknown>) {
  return apiClient<ApiData<CatalogBrand>>({
    path: "/staff/catalog/brands",
    method: "POST",
    body,
  });
}

export async function getBrand(id: number | string) {
  return apiClient<ApiData<CatalogBrand>>({ path: `/staff/catalog/brands/${id}` });
}

export async function bulkBrandVisibility(ids: number[], isActive: boolean) {
  return apiClient<ApiData<{ updated: number }>>({
    path: "/staff/catalog/brands/bulk-visibility",
    method: "POST",
    body: { ids, is_active: isActive },
  });
}

export async function updateBrand(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<CatalogBrand>>({
    path: `/staff/catalog/brands/${id}`,
    method: "PATCH",
    body,
  });
}

export async function deleteBrand(id: number | string) {
  return apiClient<{ message?: string }>({
    path: `/staff/catalog/brands/${id}`,
    method: "DELETE",
  });
}

export async function listAttributes(
  params?: Record<string, string>,
  options?: { signal?: AbortSignal },
) {
  const qs = new URLSearchParams(params).toString();
  return apiClient<ApiData<CatalogAttribute[]>>({
    path: `/staff/catalog/attributes${qs ? `?${qs}` : ""}`,
    signal: options?.signal,
  });
}

export async function listAttributeGroups() {
  return apiClient<ApiData<CatalogAttributeGroup[]>>({ path: "/staff/catalog/attribute-groups" });
}

export async function createAttributeGroup(body: Record<string, unknown>) {
  return apiClient<ApiData<CatalogAttributeGroup>>({
    path: "/staff/catalog/attribute-groups",
    method: "POST",
    body,
  });
}

export async function updateAttributeGroup(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<CatalogAttributeGroup>>({
    path: `/staff/catalog/attribute-groups/${id}`,
    method: "PATCH",
    body,
  });
}

export async function deleteAttributeGroup(id: number | string) {
  return apiClient<{ message?: string }>({
    path: `/staff/catalog/attribute-groups/${id}`,
    method: "DELETE",
  });
}

export async function createAttribute(body: Record<string, unknown>) {
  return apiClient<ApiData<CatalogAttribute>>({
    path: "/staff/catalog/attributes",
    method: "POST",
    body,
  });
}

export async function updateAttribute(id: number | string, body: Record<string, unknown>) {
  return apiClient<ApiData<CatalogAttribute>>({
    path: `/staff/catalog/attributes/${id}`,
    method: "PATCH",
    body,
  });
}

export async function deleteAttribute(id: number | string) {
  return apiClient<{ message?: string }>({
    path: `/staff/catalog/attributes/${id}`,
    method: "DELETE",
  });
}

export async function getAttribute(id: number | string) {
  return apiClient<ApiData<CatalogAttribute>>({ path: `/staff/catalog/attributes/${id}` });
}

export async function listAttributeValues(attributeId: number | string) {
  return apiClient<ApiData<AttributeValuesPayload>>({ path: `/staff/catalog/attributes/${attributeId}/values` });
}

export async function createAttributeValue(
  attributeId: number | string,
  body: { label: string; value?: string; label_translations?: Translations | null; is_active?: boolean },
) {
  return apiClient<ApiData<CatalogAttributeValue>>({
    path: `/staff/catalog/attributes/${attributeId}/values`,
    method: "POST",
    body,
  });
}

export async function updateAttributeValue(
  attributeId: number | string,
  valueId: number,
  body: { label?: string; value?: string; label_translations?: Translations | null; is_active?: boolean },
) {
  return apiClient<ApiData<CatalogAttributeValue>>({
    path: `/staff/catalog/attributes/${attributeId}/values/${valueId}`,
    method: "PATCH",
    body,
  });
}

export async function deleteAttributeValue(attributeId: number | string, valueId: number) {
  return apiClient<{ message?: string }>({
    path: `/staff/catalog/attributes/${attributeId}/values/${valueId}`,
    method: "DELETE",
  });
}

export async function reorderAttributeValues(attributeId: number | string, ids: number[]) {
  return apiClient<ApiData<CatalogAttributeValue[]>>({
    path: `/staff/catalog/attributes/${attributeId}/values/order`,
    method: "PUT",
    body: { ids },
  });
}

export async function syncCategoryTemplates(
  categoryId: number | string,
  templates: Array<Record<string, unknown>>,
) {
  return apiClient<ApiData<unknown>>({
    path: `/staff/catalog/categories/${categoryId}/specification-templates`,
    method: "PUT",
    body: { templates },
  });
}

export async function bulkUpdateProducts(body: Record<string, unknown>) {
  return apiClient<ApiData<{ uuid?: string; job_uuid?: string; status?: string }>>({
    path: "/staff/catalog/products/bulk",
    method: "POST",
    body,
  });
}

export async function getBulkJob(jobUuid: string) {
  return apiClient<ApiData<Record<string, unknown>>>({
    path: `/staff/catalog/products/bulk/${jobUuid}`,
  });
}

export type CatalogTransferJob = {
  id: string;
  status: string;
  filename: string | null;
  file_type: string | null;
  mode: string | null;
  phase: string | null;
  total: number;
  processed: number;
  failed: number;
  summary: Record<string, number>;
  preview: Array<{ line: number; product_group: string; product_name: string; action: string; variants: number }>;
  errors: Array<{ row: number; column: string; code: string; message: string; value: string; severity?: string }>;
  started_at: string | null;
  finished_at: string | null;
  queue_note: string | null;
};

export async function downloadCatalogTemplate(format: "csv" | "xlsx") {
  return apiClient<ApiData<{ filename: string; content: string; format: string; encoding: string }>>({
    path: `/staff/catalog/transfers/template?format=${format}`,
  });
}

export async function previewCatalogImport(file: File, mode: string, columnMap: Record<string, string>) {
  const body = new FormData();
  body.append("file", file);
  body.append("mode", mode);
  Object.entries(columnMap).forEach(([from, to]) => body.append(`column_map[${from}]`, to));
  return apiClient<ApiData<CatalogTransferJob>>({
    path: "/staff/catalog/transfers/preview",
    method: "POST",
    body,
  });
}

export async function executeCatalogImport(id: string, acknowledgePriceChanges: boolean) {
  return apiClient<ApiData<CatalogTransferJob>>({
    path: `/staff/catalog/transfers/${id}/execute`,
    method: "POST",
    body: { confirm: true, acknowledge_price_changes: acknowledgePriceChanges },
  });
}

export async function getCatalogImport(id: string) {
  return apiClient<ApiData<CatalogTransferJob>>({
    path: `/staff/catalog/transfers/${id}`,
  });
}

export async function catalogImportErrors(id: string) {
  return apiClient<ApiData<{ filename: string; content: string }>>({
    path: `/staff/catalog/transfers/${id}/errors`,
  });
}

export async function catalogImportHistory() {
  return apiClient<ApiData<CatalogTransferJob[]>>({
    path: "/staff/catalog/transfers/history",
  });
}

export async function exportCatalog(body: Record<string, unknown>) {
  return apiClient<ApiData<{ filename: string; content: string; format: string; encoding: string }>>({
    path: "/staff/catalog/transfers/export",
    method: "POST",
    body,
  });
}
