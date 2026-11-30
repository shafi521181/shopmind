# Checkpoint M1 — Product Field Implementation Matrix

**Date:** 2026-11-17  
**Sources:** `2026_11_16_050300_create_catalog_tables.php`, `051200_enhance_catalog_for_phase_14.php`, `052000_enhance_finance_analytics_phase_22.php`, `Product`/`ProductVariant` models, `AdminProductResource`, `Store/UpdateProductRequest`, `ProductEditorPage` / `ProductCreatePage`, browser product `#1`

**Legend:** PRESENT = DB+API+Admin UI · PARTIAL = some layers · MISSING = no DB (do not invent)

## 1. Basic information

| Field | DB | API | Admin UI | Status |
|-------|----|-----|----------|--------|
| Name | `products.name` | Yes | Create + Editor | PRESENT |
| SKU | `product_variants.sku` | Yes | Create + add variant | PRESENT (variant) |
| Slug | `products.slug` | Yes | Create only | PARTIAL |
| Barcode | `product_variants.barcode` | Yes | Create + add form | PRESENT |
| Brand | `products.brand_id` | Yes | Select | PRESENT |
| Category | `products.category_id` | Yes | Select | PRESENT |
| Subcategory | via `categories.parent_id` only | Category only | No hierarchy UX | PARTIAL |
| Short description | `products.summary` | Yes | Yes | PRESENT |
| Full description | `products.description` | Yes | Textarea | PRESENT |
| Status / publish | `status`, `published_at` | Transition API | Publish/Archive | PRESENT |

## 2. Pricing

| Field | DB | API | Admin UI | Status |
|-------|----|-----|----------|--------|
| Regular price | `product_variants.price_amount_minor` + display default | Yes | Create/add | PARTIAL (edit existing price weak) |
| Sale / compare-at | `compare_at_amount_minor` | Validated | **None** | PARTIAL |
| Cost | `cost_amount_minor` (finance migrate) | Model only; **not** in variant requests/resource | **None** | PARTIAL (DB only) |
| Currency | product + variant codes | Yes | Hardcoded BDT | PARTIAL |

## 3. Variants

| Field | DB | API | Admin UI | Status |
|-------|----|-----|----------|--------|
| Variant name/SKU/price/status | `product_variants` | Yes | List + add + toggle + delete | PARTIAL |
| Variant attributes | `product_attribute_values` | Sync endpoint | **Not on editor** | PARTIAL |
| Default flag | `is_default` | Yes | Create only | PARTIAL |
| Weight | `weight_grams` | Yes | **None** | PARTIAL |

## 4. Inventory

| Field | DB | API | Admin UI | Status |
|-------|----|-----|----------|--------|
| Warehouses / balances | inventory tables | Staff inventory APIs | Inventory module | PRESENT (separate) |
| Stock on product editor | — | — | **None** | MISSING (editor) |

## 5. Media

| Field | DB | API | Admin UI | Status |
|-------|----|-----|----------|--------|
| Gallery | `product_media` | Upload/delete/reorder | Upload + remove | PARTIAL |
| Primary / featured image | `is_primary` | Upload flag | **Not set in UI** | PARTIAL |
| Product `is_featured` | `products.is_featured` | Update request | **None** | PARTIAL |
| Alt text | `alt_text` | Optional | **Not collected** | PARTIAL |

## 6. Technical specifications

| Field | DB | API | Admin UI | Status |
|-------|----|-----|----------|--------|
| Spec rows | `product_specifications` | Sync API | **None on editor** | PARTIAL |
| Category templates | `category_specification_templates` | Category APIs | Categories page | PARTIAL |

## 7. Shipping / physical / warranty

| Field | DB | API | Admin UI | Status |
|-------|----|-----|----------|--------|
| Weight | `weight_grams` | Yes | None | PARTIAL |
| Dimensions | — | — | — | **MISSING** |
| Warranty | — | — | — | **MISSING** |
| Shipping class on product | — | — | — | **MISSING** |

## 8. SEO

| Field | DB | API | Admin UI | Status |
|-------|----|-----|----------|--------|
| SEO title/description/keywords | products columns | Store/Update + resource | **None** | PARTIAL |

## 9. Marketing relations

| Field | DB | API | Admin UI | Status |
|-------|----|-----|----------|--------|
| Related / upsell / cross-sell | — | CMS `related_products` section only | CMS only | **MISSING** (product-level) |
| Featured flag | `is_featured` | Yes | None | PARTIAL |

## 10. AI features

| Field | DB | API | Admin UI | Status |
|-------|----|-----|----------|--------|
| AI description | — | — | — | **MISSING** |
| Search embeddings / index on product | — | AI search separate | — | **MISSING** |

## Layer verdict

| Layer | Finding |
|-------|---------|
| DB | Solid core catalog + SEO + media + specs + variant cost |
| API | Strong basics/variants/media/specs; cost write missing; price shape nested |
| Admin UI | Thin: basics + SKU add + media upload + status. Far behind API |
| Browser | Product `#1` editor confirmed: Name/Brand/Category/Summary/Description/Variants/Media only |

## Missing product fields (owner-facing list)

Must still be built in UI (and some in DB): sale price, cost, SEO fields, specs editor, attribute assignment, featured, primary image, weight, stock linkage, slug edit, dimensions, warranty, shipping class, related/upsell/cross-sell, AI description/index.
