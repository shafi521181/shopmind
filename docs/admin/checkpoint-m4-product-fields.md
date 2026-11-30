# Checkpoint M4 — Product Fields

## Implemented (persist via update/show)

### Basic
name, slug, brand_id, category_id, additional_category_ids, product_type, visibility, summary, description, is_featured, search_visibility, status (via transition)

### Pricing (variant)
price_amount_minor, compare_at_amount_minor, cost_amount_minor, sale_starts_at/ends_at, currency, product tax_class, margin display (computed)

### Variants
sku, barcode, name, status, is_default, weight/dims, protect delete when order-referenced

### Inventory (read)
inventory_balances on show; low_stock_threshold on product; writes via inventory module

### Media
gallery, primary, alt, reorder, variant_id optional on upload

### Specs
product_specifications sync rows (group/label/value)

### Shipping
package_weight_grams, L/W/H mm, shipping_class, is_fragile, warranty_months/text

### SEO
seo_title/description/keywords, canonical_url, og_image_path, search_visibility, preview

### Merchandising
is_featured, product_relations (related/upsell/cross_sell)

### AI
ai_description_draft, ai_seo_draft, ai_content_status, ai_recommendation_eligible

## Deferred
Full attribute-axis combination generator UI; OG upload picker beyond path field; collections entity beyond relations.
