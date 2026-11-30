# Checkpoint F1.1 — Product Editor Architecture

## Files

| File | Role |
|---|---|
| `admin/src/features/catalog/ProductEditorPage.tsx` | Page shell: loading, hydration, validation, save pipeline, action bar. |
| `admin/src/features/catalog/productSchema.ts` | `PRODUCT_SECTIONS` (section IDs, labels, main/sidebar column) and legacy tab mapping. |
| `admin/src/features/catalog/product-editor/model.ts` | Pure editor model: form state, `productToForm`, price split/join (minor units), variant rows, combination generator, `validateEditor`, request payload builders. |
| `admin/src/features/catalog/product-editor/persistence.ts` | `persistMedia` (delete → relink → upload → attach → reorder) and `persistStock` (inventory adjustments with idempotency keys). |
| `product-editor/PriceStockSection.tsx` | Simple product: regular/sale price, SKU, opening stock. |
| `product-editor/VariantManager.tsx` | Variant axes, generator, editable variant table, bulk edits. |
| `product-editor/ProductImagesSection.tsx` | Thumbnail and gallery, variant image linking. |
| `product-editor/AttributeValuesEditor.tsx` | Product-level attributes with multiple values each. |
| `product-editor/CategorySelector.tsx` | Searchable multi-category picker with primary category. |
| `product-editor/AdvancedSection.tsx` | Specifications, related products, AI assist. |
| `product-editor/EditorCard.tsx` | Section card (`data-testid="editor-section-{id}"`). |
| `admin/src/components/forms/RichTextEditor.tsx` | Description editor (see rich text doc). |
| `admin/src/components/media/*` | Shared image components (see image audit). |

## Data flow

1. **Load.** Brands, categories (`?light=1`, the M6 lightweight category list), attributes, a related-product pool and active warehouses load in parallel. In edit mode `getProduct(id)` is then hydrated into form state, variant rows (with option combinations from `attribute_values` rows that carry a `product_variant_id`), gallery items, and a per-variant payload baseline.
2. **Edit.** All sections write into one state tree. Any change marks the page dirty.
3. **Validate.** `validateEditor` runs before any request. Issues are listed by section and the page scrolls to the first failing section. Nothing is sent while there are errors.
4. **Save (create, draft-first).**
   1. `POST /staff/catalog/products` with the product fields and all variants (including option combinations) in one request, always created as a draft.
   2. Variant IDs are mapped back to rows by SKU.
   3. Media is persisted, then opening stock is posted as adjustments.
   4. Only if every step succeeded and the user chose "Save & publish" is the product transitioned to published.
   5. If a follow-up step fails, the draft is kept (no orphaned product without its variants), the editor stays on the saved draft, and the failed items stay staged with a report listing what needs attention.
5. **Save (edit).**
   1. `PATCH` the product.
   2. Variants are saved default-last; only variants whose payload differs from the loaded baseline are `PATCH`ed. New rows are `POST`ed.
   3. Media and stock are persisted, then an optional status transition runs.
   4. The product is reloaded, resetting the baseline; rows or media that failed stay staged.

## Server-side authority

- Product, variant and media validation lives in `ProductPimRules`, `StoreVariantRequest` / `UpdateVariantRequest` and `AdminMediaController`.
- `ProductCatalogService` sanitizes the description with `App\Support\RichTextSanitizer`, normalizes tags, rejects duplicate variant combinations (`duplicate_variant_combination`) and refuses to delete order-referenced variants (`variant_in_orders`).
- Stock changes go through `/staff/inventory/adjustments` (`reason_code` `opening_stock` or `manual_adjustment`, idempotency key `pe-{batch}-{variantId}`). Adjustments that need approval come back as pending and are reported as such.
- RBAC is enforced by the staff API. The editor hides stock inputs without inventory permission, but that is a UI convenience only.

## Schema change

One additive migration: `2026_11_18_200000_add_f1_1_product_tags.php` adds a nullable JSON `products.tags` column (guarded by `hasColumn`). No destructive migrations; `migrate:fresh` was not run.
