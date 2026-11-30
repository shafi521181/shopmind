# Checkpoint M4 — API & Database

## Migration

`2026_11_18_100000_add_m4_product_pim_fields.php` (additive)

- products: type, visibility, tax/shipping, dims, warranty, SEO extras, AI drafts, low_stock_threshold
- product_variants: sale window, dims, package_weight
- `product_relations`, `category_product`

## New/extended routes

- `POST .../products/{product}/duplicate`
- `POST .../products/{product}/ai-suggest`
- `PUT .../products/{product}/relations`
- Show includes inventory_balances + relations + additional categories
- Variant cost + flat price fields in resource

## Compatibility

M3 `AdminProductListResource` unchanged (still slim).
