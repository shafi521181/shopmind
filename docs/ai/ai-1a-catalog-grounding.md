# AI-1A catalog grounding

The database remains the source of prices, slugs, and stock status. The model is not asked to invent them.

`SemanticSearchService` still extracts filters, then `SqlCatalogSearchIndex` calls `ProductQueryService::listPublished` with a cap of 8 (`shopmind.ai.limits.max_products_per_response`). Published status, `published_at`, and search visibility are the existing public scope. Drafts are not returned.

`CatalogGrounding::toPublicCard` now adds:

- `title` (the product name)
- `slug`
- `price_amount_minor` and `currency_code` from the default active variant, otherwise the product default
- `availability` using `StockStatus` on the sum of loaded balance `available()` values
- `variants[]` with id, sku, name, price, availability, and `matches_request`

Sellable unit counts are not added to the public card. Checkout is still the stock lock.

New optional filters on the existing catalog query, applied only when the AI parser sets them: `variant_color`, `variant_size`. `on_sale` was already implemented and is now passed through. A sale is a variant whose `compare_at_amount_minor` is greater than `price_amount_minor` inside the sale window. No discount percentage is calculated by the assistant.

N+1 is avoided by the existing `variants.inventoryBalances` eager load on `listPublished`, and the same load was added to `publishedByIds`.

## Live check

`GET /api/v1/catalog/products/f1-1-qa-linen-shirt` returned product 17, price `199000`, product availability `in_stock`, default variant 17 (`QA-LINEN-BLACK-S`).

`POST /api/v1/ai/sessions` then chat “Show me shirts under 5000 taka” returned HTTP 200, one product, id 17, price `199000`, availability `in_stock`, variant id 17. `live_model_called` was false.

The catalog detail marks variant 17 itself `low_stock` while the product total is `in_stock`. The AI card’s product status matched the product total. The per-variant status inside that AI payload was not printed before the rate limit blocked a follow-up call. Isolated PHPUnit covers a variant id and `in_stock` when the balance is 8.
