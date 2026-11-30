# Checkpoint M4 — Pricing & Variants

## Pricing rules

- Minor units only; min 0
- Compare-at must be ≥ regular when both set
- Cost writable on variant; margin % computed for staff
- Sale window optional timestamps on variant
- Default product display price synced from default variant (`ProductPublicationService`)

## Variants

- Create/update/delete via existing staff routes
- Soft-delete blocked when `order_items.product_variant_id` exists → discontinue instead
- SKU uniqueness enforced (including trashed)
- Flat `price_amount_minor` + nested `price` in resource for admin compatibility
