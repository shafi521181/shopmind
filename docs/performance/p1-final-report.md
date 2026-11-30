# P1 final report

Date: 2026-11-19. No deploy. Development data was not reset. No payment credentials were changed.

## 1. Root cause

Admin tables were slow because `php artisan serve` is a single worker and OPcache was off. SQL on the development data was 3–38 ms. Twenty overlapping product requests took 4,841 ms, about twenty times one request.

The first endpoints in the baseline also include a cold MySQL buffer. Their warm p50 (600–1,700 ms) is not the steady cost. After the buffer was warm, the same server sat near 215–250 ms while SQL stayed under 35 ms.

## 2. Local server

| | Before | After |
| --- | --- | --- |
| Process | `php artisan serve` on `127.0.0.1:8000` | Apache 2.4.66 `mod_php` on `127.0.0.1:8001` |
| OPcache | off in that process | on, timestamps rechecked every request |
| Admin API | port 8000 | `admin/.env` points at port 8001 |

Restart steps are in `p1-php-runtime.md`. Port 8000 is still the slow single-worker option.

## 3. Endpoints audited

26 HTTP endpoints, 1 cold + 20 warm each. There is no variants index; variants were measured on the product show route. Recorded in `p1-before.json` and `p1-after.json`.

## 4. Slowest endpoints before the server change

On the cold-buffer part of the baseline: products warm p50 969 ms (SQL 28.54 ms), categories 899 ms, brands 865 ms. On the steady part of the same run: analytics 251 ms, coupons 246 ms, public products 230 ms. Slowest p95 in the steady part was staff users at 1,226 ms.

## 5. Database

Additive index `products_deleted_updated_id_index` on `(deleted_at, updated_at, id)`, applied to the development database and to `shopmind_p1_perf`.

Product list no longer runs `MIN(id)` across every variant. The list select omits `summary` and `description`. Article lists omit `body`.

On 50,000 isolated products, list SQL went from 49.17 ms to 28.58 ms. The count went from a 44.63 ms full scan to a 14.26 ms index lookup.

## 6. Cache

Redis is not installed for PHP and was not running. `CACHE_STORE` stays `database`. No cache-aside layer was added. Orders, payments, and stock are not cached.

## 7. Authentication

No auth or RBAC check was removed. Permission lookup is already once per user per request after the enum check. The full Apache benchmark saw 401s inside the 20-wide burst (6, then 8). Three later isolated bursts were 20/20 HTTP 200. That 401 was not reproduced and no auth code was changed for it.

## 8. Payloads

List payload sizes did not change. Products stayed 11,225 bytes. The list JSON was already a single thumbnail and the default variant.

## 9. React

Search debounce and abort were already in `useServerTable`. The API base URL now targets Apache. The product editor starts the product fetch, warehouses, and selector calls together instead of in three steps. `StrictMode` still double-fetches some dev effects. TanStack Query was not added.

## 10. Latency

Warm HTTP, milliseconds. SQL is not HTTP. Percentages use the steady baseline endpoints and the concurrency run. The products p50 on port 8000 is inflated by buffer warmup, so it is shown but not used as the percentage.

| Endpoint | Before p50 / p95 | After p50 / p95 | Before SQL | After SQL | Bytes |
| --- | --- | --- | --- | --- | ---: |
| products | 969 / 1745 | 62 / 85 | 10 q / 28.54 ms | 9 q / 28.55 ms | 11225 |
| categories | 899 / 1101 | 49 / 75 | 8 / 37.85 | 7 / 5.17 | 2313 |
| brands | 865 / 1287 | 52 / 70 | 5 / 32.02 | 4 / 20.80 | 1633 |
| orders | 623 / 798 | 46 / 68 | 6 / 31.08 | 5 / 15.34 | 999 |
| customers | 631 / 712 | 51 / 75 | 6 / 28.46 | 5 / 20.10 | 918 |
| inventory | 603 / 664 | 46 / 73 | 8 / 24.98 | 7 / 14.29 | 6885 |
| coupons | 246 / 438 | 60 / 82 | 4 / 16.56 | 4 / 9.23 | 1644 |
| analytics | 251 / 276 | 71 / 84 | 27 / 34.55 | 27 / 33.87 | 5041 |
| public products | 230 / 258 | 58 / 96 | 7 / 24.61 | 7 / 24.31 | 8755 |
| audit events | 225 / 255 | 56 / 85 | 5 / 13.82 | 5 / 6.42 | 16252 |

Steady public-catalog p50 improved 75% (230 ms to 58 ms). Steady analytics p50 improved 72% (251 ms to 71 ms). Every after-run warm p95 in `p1-after.json` is under 100 ms.

## 11. Concurrency

Product list wall time: 1 / 5 / 10 / 20 requests.

- Before: 297 / 1,267 / 2,636 / 4,841 ms, all 200.
- After: 64 / 151 / 164 / 268 ms. The 20-wide sample in that file is 12×200 and 8×401.
- Later isolated bursts: 20×200, three times. Shell time includes PHP boot, so it is not compared to the 268 ms.

20-wide wall time dropped about 94% (4,841 ms to 268 ms) on that mixed-status sample.

## 12. Browser

List pages became usable well under 1 second. The slowest observed staff API on an in-app transition was categories at 192 ms. Product search issued one request. Details are in `p1-browser-acceptance.md`.

## 13. Tests

| Check | Result |
| --- | --- |
| `php artisan test` | 201 passed |
| Admin ESLint | 0 errors, 2 existing fast-refresh warnings |
| Admin Vitest | 129 passed, then editor tests 8 passed again after the parallel load change |
| Admin `tsc -b` and Vite build | passed |
| Storefront `tsc --noEmit` | passed after the syntax repairs in `p1-storefront.md` |
| Storefront Vitest | 120 passed |
| Storefront `next build` | passed |

## 14. Remaining bottlenecks

- Port 8000 is still serial if a script or an old env uses it.
- The product editor still requests a 50-product related pool, brands, categories, and attributes with the product. They start together now. A full browser reload still queues them on six connections per host.
- Dev `StrictMode` doubles some requests. The production bundle does not.
- Redis is absent, so there is no shared cache for categories or settings.
- Analytics still runs 27 queries. On this dataset that is 34 ms.
- The 20-wide 401s inside the long benchmark were not reproduced later and are not explained.

## 15. Targets

Measured on warm Apache, small development database, profiler header on for the HTTP table:

| Target | Result |
| --- | --- |
| Paginated admin list ≤ 250 ms | Met. Warm p50 33–72 ms, warm p95 under 100 ms. |
| Heavy analytics ≤ 800 ms | Met. 71 ms p50, 84 ms p95. |
| Typical GET ≤ 100 ms | Met for these uncached lists. They are not served from Redis. |
| Admin table usable ≤ 1 s | Met on the browser pass (slowest list API 192 ms). |
| Loaded route transition ≤ 300 ms | Met for the in-app list transitions that were timed. |

The 20-concurrent sample inside the full benchmark is not marked pass: 8 of 20 returned 401. Isolated bursts of the same size later returned 200.
