# AI-1E cart validation

## Code change

`CartService::addItem` now rejects a variant whose product is missing or not publicly visible with HTTP 422 `product_unavailable`. Active-variant and missing-variant checks are unchanged. Stock is still not reserved on add. Checkout remains the inventory gate. This does not change reservation accounting.

## Isolated sqlite

| Action | Result |
| --- | --- |
| Add QA-1E-BLK-M quantity 1 | 200. Variant id, SKU, and unit price 150000 minor units match |
| Update quantity to 2 | 200. Price unchanged |
| Remove the line | 200. Items empty |
| Add draft SKU QA-1E-DRAFT | 422 `product_unavailable` |
| Add inactive SKU QA-1E-INACTIVE | 422 `variant_unavailable` |
| Unknown variant id | 422 validation on `product_variant_id` (`exists` rule), not 404 |
| Add sold-out active SKU QA-1E-OOS | 200. Current SF-2 contract. Checkout tests still reject unavailable inventory |

No order was created. No checkout was submitted.

## Shared MySQL

`GET /api/v1/cart` returned 200 with 0 items in 323 ms. Add-to-cart of a published variant is BLOCKED in the shared browser because no published variant exists. The stale localStorage card from earlier checkpoints was not used as evidence of a successful add.
