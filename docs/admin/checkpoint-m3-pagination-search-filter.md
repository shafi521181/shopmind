# Checkpoint M3 — Pagination, Search, Filter, Sort

## Query parameters (common)

| Param | Behavior |
| --- | --- |
| `page` | 1-based |
| `per_page` | 10–100 (UI offers 10/25/50/100) |
| `q` | Debounced server search |
| `sort` | Allowlisted field key |
| `dir` | `asc` \| `desc` |

URL persistence prefix examples: `products_*`, `orders_*`, `customers_*`, `cms_pages_*`, `brands_*`.

## Products

**Search:** name, slug, SKU, barcode, category name, brand name  
**Filters:** `status`, `category_id`, `brand_id`, `stock_status` (`in_stock`\|`low_stock`\|`out_of_stock`), `min_price`/`max_price`, `created_from`/`created_to`  
**Sort:** name, created_at, updated_at, price, status, published_at

## Orders

**Search:** order_number, guest_email, customer name/email  
**Filters:** status, payment_status, fulfillment_status, placed_from/to  
**Sort:** placed_at, created_at, updated_at, total, status, order_number  
**Order status values:** placed, paid, fulfilling, shipped, delivered, cancelled, returned

## Customers

**Search:** name, email, profile display_name  
**Filters:** lifecycle_stage, registered_from/to  
**Sort:** id, name, email, created_at, updated_at  
Phone search **not** implemented (no phone column on CRM profile).

## CMS pages / Brands / Articles / Media

| Module | Search | Filters | Notes |
| --- | --- | --- | --- |
| CMS pages | title, slug, seo_title | status, workflow, locale, template | sections_count |
| Brands | name, slug | — | Server page on BrandsPage |
| Articles admin | title, slug | status, type, locale | `adminIndex` upgraded |
| Media | filename, alt, path | — | per_page capped at 100 |

## Frontend UX

- Debounce ~320ms
- AbortController cancels superseded requests
- Empty / error / retry on DataTable
- Page reset on search/filter/sort/page-size change
