# P1 baseline

Source: `backend/storage/app/p1-before.json`.

- When: 2026-11-19T20:25:26Z
- Server: `http://127.0.0.1:8000` (`php artisan serve`, PHP 8.3.30 CLI, OPcache off in that process)
- Samples: 1 cold + 20 warm. p50 and p95 exclude the cold sample.
- Auth: Sanctum bearer token for `admin@shopmind.local`
- Profiler: `X-P1-Profile: 1` (debug only). SQL time is the header value, not the HTTP time.
- Dataset: products 20, variants 28, categories 8, brands 4, attributes 4, attribute options 8, orders 1, users 3, inventory balances 12, movements 15, warehouses 1, suppliers 0, purchase orders 0, coupons 2, campaigns 0, CMS pages 5, articles 0, reviews 0, tickets 0, payment transactions 0, audit events 128.

The first endpoints in this run are slower because MySQL’s buffer pool was cold. Later endpoints sit near 220–250 ms with SQL still under 35 ms. Do not read the early HTTP numbers as the steady per-request cost.

| Endpoint | Records | Queries | SQL ms | Cold HTTP | Warm p50 | Warm p95 | Bytes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| products | 20 | 10 | 28.54 | 1547 | 969.36 | 1744.98 | 11225 |
| product detail | 1 | 14 | 19.97 | 1345 | 354.31 | 696.27 | 2663 |
| categories | 8 | 8 | 37.85 | 612 | 899.17 | 1101.04 | 2313 |
| brands | 4 | 5 | 32.02 | 632 | 864.63 | 1286.66 | 1633 |
| attributes | 4 | 4 | 11.95 | 1019 | 786.46 | 1042.98 | 1891 |
| attribute values | 8 | 5 | 13.56 | 678 | 655.95 | 796.94 | 613 |
| orders | 1 | 6 | 31.08 | 643 | 623.16 | 798.43 | 999 |
| customers | 3 | 6 | 28.46 | 625 | 631.46 | 712.27 | 918 |
| inventory balances | 12 | 8 | 24.98 | 642 | 603.22 | 664.45 | 6885 |
| stock movements | 15 | 7 | 20.82 | 642 | 607.25 | 662.94 | 10233 |
| warehouses | 1 | 4 | 12.50 | 611 | 586.51 | 624.82 | 243 |
| suppliers | 0 | 3 | 10.03 | 613 | 598.88 | 658.54 | 639 |
| purchase orders | 0 | 4 | 20.04 | 624 | 591.44 | 667.93 | 637 |
| coupons | 2 | 4 | 16.56 | 934 | 246.37 | 437.83 | 1644 |
| campaigns | 0 | 3 | 6.24 | 255 | 226.89 | 251.11 | 643 |
| CMS pages | 5 | 4 | 15.52 | 228 | 226.78 | 269.06 | 12680 |
| CMS media | — | 5 | 7.11 | 263 | 231.06 | 259.49 | 3341 |
| product media | — | 5 | 30.98 | 252 | 231.82 | 252.23 | 2232 |
| articles | 0 | 3 | 30.55 | 214 | 214.90 | 255.42 | 611 |
| reviews | 0 | 3 | 13.37 | 229 | 228.26 | 280.74 | 587 |
| tickets | 0 | 3 | 32.47 | 211 | 220.41 | 235.67 | 587 |
| finance transactions | 0 | 3 | 13.59 | 288 | 224.73 | 255.80 | 643 |
| analytics dashboard | — | 27 | 34.55 | 281 | 251.42 | 276.14 | 5041 |
| staff users | 3 | 6 | 10.80 | 240 | 228.41 | 1225.55 | 1009 |
| audit events | 128 | 5 | 13.82 | 238 | 224.75 | 255.44 | 16252 |
| public products | 20 | 7 | 24.61 | 245 | 229.79 | 257.70 | 8755 |

Concurrent product-list HTTP, same server, after the table above:

| Parallel requests | Wall ms | Statuses |
| ---: | ---: | --- |
| 1 | 296.81 | 200 |
| 5 | 1267.31 | 200 |
| 10 | 2636.15 | 200 |
| 20 | 4840.71 | 200 |

Frontend usable time was not measured on this server. The admin dev server was still pointed at port 8000, which is the slow path.
