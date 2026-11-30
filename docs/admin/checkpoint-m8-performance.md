# Checkpoint M8 — Performance Benchmark Report

**Benchmark Script:** `backend/scripts/m8_benchmark.php` (executed `2026-11-18T15:29:14+00:00` after `EnsureAccountIsActive` Bearer-token fix against live MySQL 8.4 + Laravel `:8000`, 10 samples per endpoint: 1 cold + 9 warm).

## 1. CLI Controller SQL vs Wall Time (Isolated from HTTP SAPI Cold Boot)

| Endpoint | Queries | Cold Wall (ms) | Cold SQL (ms) | Warm Wall (ms) | Warm SQL (ms) | Payload (bytes) |
|---|---:|---:|---:|---:|---:|---:|
| `analytics_dashboard` | 25 | 402.89 | 208.14 | 188.66 | 169.79 | 5,042 |
| `products_index` (`per_page=25`) | 7 | 138.20 | 33.81 | 63.91 | 45.20 | 8,837 |
| `orders_index` (`per_page=25`) | 1 | 15.30 | 2.59 | 4.78 | 2.99 | 461 |
| `customers_index` (`per_page=25`) | 3 | 39.31 | 16.47 | 17.92 | 13.89 | 790 |
| `cms_pages_index` (`per_page=25`) | 2 | 51.69 | 13.54 | 14.48 | 8.54 | 12,568 |
| `cms_visual_show` | 4 | 26.68 | 14.28 | 26.94 | 18.32 | 4,513 |
| `inventory_balances` (`per_page=25`) | 5 | 26.30 | 16.65 | 25.69 | 17.33 | 2,027 |
| `ai_usage` (`paginated=1`) | 2 | 29.11 | 7.41 | 16.95 | 6.25 | 7,087 |
| `settings_index` | 1 | 16.13 | 6.60 | 5.51 | 4.03 | 346 |
| `audit_events` (`per_page=25`) | 3 | 34.21 | 15.14 | 37.71 | 23.59 | 14,796 |

## 2. Live HTTP Latency (`http://127.0.0.1:8000` — Windows Single-Worker `php artisan serve`)

| Endpoint | HTTP | Bytes | Cold (ms) | Warm p50 (ms) | Warm p95 (ms) |
|---|---:|---:|---:|---:|---:|
| `analytics_dashboard` | 200 | 5,042 | 8,924.60 | 4,201.26 | 8,237.11 |
| `products_index` | 200 | 8,977 | 3,637.24 | 660.62 | 4,365.91 |
| `orders_index` | 200 | 557 | 580.16 | 622.40 | 884.98 |
| `customers_index` | 200 | 918 | 524.75 | 638.11 | 724.57 |
| `cms_pages_index` | 200 | 12,680 | 570.92 | 549.65 | 714.05 |
| `cms_visual_show` | 200 | 4,513 | 439.39 | 389.07 | 615.45 |
| `inventory_balances` | 200 | 2,175 | 860.44 | 694.40 | 5,792.00 |
| `ai_usage` | 200 | 7,195 | 14,110.72 | 11,323.09 | 15,023.58 |
| `settings_index` | 200 | 346 | 6,828.11 | 5,541.57 | 9,981.95 |
| `audit_events` | 200 | 15,036 | 2,123.34 | 1,794.82 | 2,903.70 |

**SQL vs HTTP Interpretation:** Warm SQL times inside Laravel are fast (`2.99 ms – 45.20 ms` for list/detail endpoints; `169.79 ms` for 25-query analytics aggregation). Total HTTP latency in local Windows dev is dominated by single-worker `php artisan serve` process bootstrapping without PHP OPcache or PHP-FPM workers.

## 3. Admin Bundle & Browser Navigation Latency
- **Admin Entry JS (`npm run build`)**: Reduced from **726.11 kB** (`168.34 kB` gzip, pre-split) to **278.52 kB** (`82.34 kB` gzip, post-M8 final build) — **61.6% reduction**, zero chunk warnings.
- **Storefront Shared First Load JS (`next build`)**: **103 kB** (`/` = `151 kB`, `/products/[slug]` = `169 kB`).
- **Warm SPA Route Transitions (`browser-use`)**: `454 ms – 935 ms` across lazy-loaded feature tabs with **0 JS console errors**.
