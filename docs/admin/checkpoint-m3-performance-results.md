# Checkpoint M3 — Performance Results

## Before → after (measured where comparable)

| Metric | Before (M1 / fat list) | After (M3 slim + server page) | Notes |
| --- | --- | --- | --- |
| Products list payload (seed ~13 rows) | ~12.6 KB | **7.3 KB** | ~42% smaller JSON |
| Products SQL time | ~60 ms (M1) | ~42–55 ms | Same order of magnitude; more eager joins for stock |
| Products query count | ~5 (M1) | 7 | Extra inventory balance queries for stock column |
| Client full-list paging | Yes (M2) | **No** for Products/Orders/Customers/CMS Pages/Brands | Uses server meta |
| KPI accuracy | Counted loaded rows | Summary endpoints | Authoritative totals |
| Admin bundle | ~681.59 kB (M2) | **692.89 kB** | +server table helpers; code-split still deferred |

## HTTP end-to-end staff latency

Not re-sampled in browser this checkpoint. M1 cold/warm (1.8–11.5 s / 1.4–2.4 s) was dominated by **auth/session/app overhead**, not SQL. M3 reduces payload hydrate + avoids over-fetch; it does **not** claim those HTTP numbers are now sub-second without a new browser measurement.

## Acceptance vs goals

| Goal | Result |
| --- | --- |
| Meaningfully reduce list payloads | **Met** for products (measured) |
| Avoid loading full datasets for pagination | **Met** for wired modules |
| Reduce redundant KPI derivation from pages | **Met** (summary routes) |
| Warm API latency claim with p50/p95 | **Not claimed** (insufficient HTTP samples) |
| Preserve correct filter/sort pages | **Met** via feature tests |

## Script

Re-run: `php backend/scripts/m3_list_benchmark.php`
