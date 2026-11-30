# Checkpoint M3 — API Optimization

## Slim list resources

### Products — `AdminProductListResource`

Includes: id, name, slug, status, sku, barcode, currency, list price, brand/category refs, thumbnail, stock_available, timestamps.  
Excludes: full variant collections, specifications, attribute graphs, full media galleries.

Eager load: brand, category, ordered media, default/min variant + inventory balances only.

### Orders — `AdminOrderListResource`

Includes: order_number, statuses, totals, customer name/email, items_count, placed/created/updated.  
Excludes: items, timeline, payment attempts, shipments, allocations.

Eager load: `user:id,name,email` + `withCount('items')`.

### CMS pages

`withCount('sections')` instead of embedding section bodies on directory.

### Customers

Unchanged envelope; list still loads `profile` only (no 360 aggregation).

## Summary endpoints

| Route | Purpose |
| --- | --- |
| `GET /api/v1/staff/catalog/products/summary` | total / published / draft / archived |
| `GET /api/v1/staff/orders/summary` | total / placed / delivered / cancelled |
| `GET /api/v1/staff/crm/customers/summary` | total / active / vip / lead |

KPI cards on directories consume these instead of counting the current page.

## Query guards

- `per_page` clamped 1–100
- Sort allowlists in `ProductQueryService`, `OrderService`, CRM index, CMS pages, brands, articles
- Search uses bound `LIKE` parameters (no raw interpolation of column names)
- Stock filters use `whereExists` + `HAVING` on inventory balances (not invalid `whereHas`+having)

## Categories note

`AdminCategoryController@index` still returns the **full tree** with children/templates/attributes for the tree editor. Slim pagination deferred — see other-modules doc.
