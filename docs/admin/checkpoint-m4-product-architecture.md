# Checkpoint M4 — Product Architecture

## Scope

Enterprise PIM for single-vendor catalog: Admin Product Editor + View, additive schema, extended staff APIs, storefront SEO/related consumption. M3 list contracts preserved.

## Layers

| Layer | Responsibility |
| --- | --- |
| `products` / `product_variants` | Authoritative catalog + pricing fields |
| `inventory_balances` | Authoritative stock (editor read-only) |
| `product_specifications` | Dynamic key/value specs |
| `product_relations` | related / upsell / cross_sell |
| `category_product` | Additional categories (primary stays `category_id`) |
| `ProductCatalogService` | Create/update/duplicate/sync specs/relations/variants |
| `ProductAiAssistService` | Review-required drafts; honest unavailable without OpenAI |
| Admin editor | Tabbed PIM UI with sticky save bar |
| Storefront PDP | SEO metadata + related IDs from API |

## Non-goals (deferred)

- Full variant attribute matrix UI (axes listed; sync API exists)
- Invented tax/carrier pricing
- Second inventory ledger
- Production deploy / M5+
