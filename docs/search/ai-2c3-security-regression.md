# AI-2C.3 search security regression

Shared MySQL was not modified. Publication and leakage cases ran on isolated SQLite fixtures. Live probes used the existing published catalog only.

## Isolated suite

`php artisan test tests/Feature/Api/V1/Search` — 18 passed, 385 assertions.

Covered by those tests:

- Draft and archived products are excluded from the index and from public search.
- A stale search document cannot return an unpublished product.
- Suggestion responses are limited, grounded in published products, and do not include a score.
- An 81-character suggestion query is rejected.
- Suggestion bursts hit the existing per-minute limit.
- AI search still reports semantic retrieval unavailable.

## Live API, 2026-11-21

| Request | Result |
| --- | --- |
| `GET /api/v1/catalog/search/suggestions?q=sare` | 200. Query `saree`, product id 24, Pistachio saree |
| `q=' OR 1=1--` | 200. All suggestion groups empty. No SQL error |
| 81-character `q` | 422 |
| `GET /api/v1/catalog/products?q=saree&sort=not-a-sort` | 200. Unknown sort uses the existing newest fallback. The value is not interpolated into SQL |
| `GET /api/v1/catalog/facets?q=saree` | 200. Category saree count 1, brand Aarong count 1, price min and max 225000 minor |
| `GET /api/v1/ai/search?q=saree` | 200 |

There is no `/api/v1/catalog/products/facets` route. Facets are `GET /api/v1/catalog/facets`.

## Status

PASS for the tested injection, length, publication, and private-field cases. Invalid sort remains a silent fallback, not a 422. That behavior was not changed.
