# AI-2C.1 performance

These numbers are not a production-scale claim. The shared catalog has one published product. The isolated set has 28 products.

## Isolated catalog API

`Ai2c1StorefrontSearchTest`, sqlite `:memory:`, 20 sequential `GET /api/v1/catalog/products?q=shirt&per_page=10&sort=relevance` calls. Dataset is 25 shirts + 2 published sarees + 1 draft = 28. Candidate cap 200. Error count in that loop: 0.

| Metric | Value |
| --- | --- |
| p50 | 11.86 ms |
| p95 | 14.82 ms |

p50 is the 10th sorted sample (index 9). p95 is the 19th (index 18). SQL query count was not instrumented. The same run's AI-2A probe, 40 products, was p50 12.68 ms, p95 19.83 ms, 11 queries, 0 errors. That probe is the existing indexer test, not the storefront path.

## Shared development API

Single samples after MySQL was accepting connections. One published product. Not a percentile.

| Query | HTTP | Time | Cards |
| --- | --- | --- | --- |
| `saree` | 200 | 223 ms | 1 |
| `শাড়ি` | 200 | 190 ms | 1 |
| `aarong` | 200 | 100 ms | 1 |
| `green saree` | 200 | 74 ms | 1 |
| `under 2200` | 200 | 46 ms | 0 |
| `under 2500` | 200 | 56 ms | 1 |
| `unknown-product` | 200 | 85 ms | 0 |
| AI `শাড়ি` | 200 | 523 ms | 1 |

The first storefront `/search?q=saree` in this session returned the existing catalog-unavailable error. Laravel log showed `SQLSTATE[HY000] [2002]` to `127.0.0.1:3306`. `php artisan serve` is single-process on this Windows host (`forking is not supported`), so each refused connection occupied the worker for about 8–16 seconds and the storefront client timed out. That was MySQL not running, not the search ranking. Starting the existing Laragon `mysqld` against `E:/laragon/data/mysql-8.4` cleared it. No schema change and no reseed.

## Candidate cap

Public search paginates inside 200 lexical candidates. The AI path still uses 50. Neither number was load-tested against a large catalog. `shopmind_p1_perf` was not used.
