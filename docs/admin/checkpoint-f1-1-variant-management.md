# Checkpoint F1.1 — Variant Management

## Model

- A variant's option combination is stored as `product_attribute_values` rows with `product_variant_id` set, one row per axis (e.g. Color = Black, Size = S).
- Product-level attributes are rows with `product_variant_id = null`. A product-level attribute sync never deletes variant rows.
- Prices are integer minor units. The editor shows **Regular** and **Sale** prices. With a sale price, Sale becomes `price_amount_minor` and Regular becomes `compare_at_amount_minor`; without one, Regular is `price_amount_minor`.

## Generator

- Choose variant axes (attributes flagged as variant axes) and tick option values. The UI shows the combination count before generating.
- `generateCombinations` builds the cartesian product, names rows "Black / S", and derives SKUs from the prefix (`PREFIX-BLACK-S`). Colliding SKUs get a suffix (`-2`).
- **Duplicate guard.** Combinations that already exist are skipped. Regenerating the same selection reports "nothing new to generate".
- **Size guard.** More than `MAX_GENERATED_VARIANTS` (100) combinations are refused, with a message.

## Variant table

- Inline editing of SKU, name, regular/sale price, cost, opening stock or stock delta, status, default flag, and variant image.
- **Bulk edit** applies price, sale price, stock or status to selected rows.
- **Validation** (`validateEditor`) blocks the save on:
  - a duplicate SKU;
  - a sale price ≥ the regular price;
  - a duplicate combination or a missing axis value;
  - negative opening stock;
  - stock entered without a warehouse or without inventory permission;
  - an invalid canonical URL.
- Exactly one default variant is enforced (`normalizeDefault`). On save, the default is written last so the server never sees two defaults.

## Safety rules

- **Order-referenced variants are never deleted.** `ProductCatalogService::deleteVariant` throws `variant_in_orders` (422) when an `order_items` row references the variant. The editor shows the message and suggests marking it Discontinued or Inactive instead.
- **Duplicate combinations are rejected on the server** too (`duplicate_variant_combination`), so a direct API call can't create a duplicate.
- **Stock goes through inventory services only.** The editor posts `/staff/inventory/adjustments` per variant with an idempotency key. Pending adjustments are reported, not counted as posted.
- **Efficient edits.** When saving an existing product, only variants whose payload changed are `PATCH`ed (F1.1 fix; previously every variant was re-sent on each save).

## Storefront

- The PDP variant selector lists active variants only. Inactive Navy/M was hidden in the live test.
- Selecting a variant updates price and SKU, and the gallery jumps to that variant's linked image when there is one.
- Specifications aggregate variant option values into one row per attribute (e.g. "Color: Black, White, Navy").
