# Checkpoint M6 — Performance Results

Measured via `php backend/scripts/m6_list_benchmark.php` on local MySQL seed data (CLI bootstrap, excludes HTTP/auth).

| Endpoint | Queries | Wall (ms) | SQL (ms) | Payload (bytes) | Notes |
|---|---|---|---|---|---|
| `categories_light` (`?light=1`) | 1 | 676.95 (cold) | 614.62 | **615** | **73.4% smaller** than `categories_full_tree` (2,313 bytes, 5 queries) |
| `categories_paginated` | 5 | 910.56 (cold) | 796.54 | 2,447 | Server-paginated with `products_count` |
| `attributes_paginated` | 1 | 10.62 | 5.11 | 461 | Server-paginated + group/type filters |
| `inventory_balances` | 5 | 57.56 | 47.86 | 2,027 | Includes warehouse + variant/product refs |
| `suppliers` | 1 | 19.10 | 14.18 | 487 | Server-paginated with PO/variant counts |
| `coupons` | 1 | 84.86 | 77.12 | 487 | Server-paginated with campaign ref |
| `finance_transactions` | 1 | 22.05 | 7.58 | 487 | Masked payload resource + order ref |

## Admin Bundle

- `npm run build` (`vite build`): `index` **627.86 kB** (`146.89 kB` gzip) with lazy CMS routes (`VisualBuilderPage` 75.78 kB) preserved.

## M3 Compatibility

Products, Orders, Customers, CMS Pages, and Brands M3 slim DTOs and server pagination remain intact with zero regression.
