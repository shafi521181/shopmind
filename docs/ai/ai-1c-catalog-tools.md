# AI-1C catalog tools

The model may call two read-only tools. Unknown names and unknown arguments are rejected before a query runs.

## search_products

Arguments: `q`, `min_price_minor`, `max_price_minor`, `category`, `brand`, `color`, `size`, `in_stock`, `on_sale`.

- Strings are length-capped and passed through `PromptInjectionGuard`.
- Prices must be integers from 0 through 100,000,000 minor units.
- `q` is a catalog name filter through `ProductQueryService::listPublished`. It is not SQL.
- Category and brand match an existing slug or id. A value that is not a slug returns no rows.
- Color and size use the existing variant filters.
- The page size is the configured product cap (8).

## compare_products

Arguments: `product_ids`, two to four integers.

`ProductComparisonService` loads published products only. Fewer than two published ids returns `invalid_arguments` instead of inventing a comparison.

## What the model receives

Product summaries are not included. A title or variant name that matches an injection pattern is replaced before it is sent. The customer response still uses catalog ids, slugs, titles, prices, availability, and variants from MySQL.

## What the model cannot do

There is no SQL tool, no stock write, no price write, and no order or payment tool. Tool depth stops at `AI_MAX_TOOL_ROUNDS`. The last round cannot start another tool call.
