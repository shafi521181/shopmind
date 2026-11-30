# Checkpoint M1 — Admin Table & API Performance

**Date:** 2026-11-17  
**Environment:** Local Laragon — Laravel `php artisan serve :8000`, Admin Vite `:5174`, MySQL  
**Dataset (measured):** products=13, variants=13, orders=0, users=2, categories=5, brands=3, cms_pages=3, attributes=0

## Executive finding

Owner-perceived slowness is **real in the browser**, but **not caused by heavy SQL at current seed size**.

| Layer | Observation |
|-------|-------------|
| SQL (in-process) | Products list ~60ms / 5 queries; CMS pages ~6ms / 3 queries; product show ~11ms / 7 queries |
| Authenticated HTTP from browser (cold) | Products **4264ms**, Customers **11590ms**, Brands **8273ms**, Categories **4838ms**, Orders **4047ms**, CMS **1861ms** |
| Authenticated HTTP (warm sequential) | Products **1418ms**, Customers **2445ms**, Brands **1907ms**, CMS **1918ms** |
| Payload | Products list ~13 KB; CMS pages (with sections) ~10 KB for 3 pages |

**Target for M3:** staff list endpoints **p95 &lt; 300ms** warm locally; tables must not re-fetch entire catalogs for client paging.

## Measured SQL (ProductQueryService / Eloquent)

### Products staff list (`listForStaff`, per_page=20)

| Metric | Value |
|--------|-------|
| Wall time | 60.1 ms |
| Query count | 5 |
| Rows | 13 |

Queries: count → products page → brands eager → categories eager → **all variants for listed products**.

**Issue:** Eager-loading **full `variants`** on directory lists inflates payload and work as catalog grows. Directory UI mostly needs price/SKU summary + thumb.

### CMS pages index

| Metric | Value |
|--------|-------|
| Wall time | 6.4 ms |
| Query count | 3 |
| Pattern | Eager `sections` for every page in the page |

**Issue:** Listing pages pulls **all section JSON**. Will degrade as pages accumulate sections; list should return section **counts** only.

### Orders / users

Fast at zero/near-zero rows; not representative of production volume.

## N+1 status

| Endpoint area | N+1 today? | Notes |
|---------------|------------|-------|
| Products staff list | Mitigated | Eager brand/category/variants |
| CMS pages list | Mitigated but heavy | Eager all sections |
| Product show | Mitigated | 7 queries with nested attribute values |

## Indexes (catalog)

Present on products: `slug` unique, `status`, `is_featured`, `published_at`, `(category_id,status)`, `(brand_id,status)`, soft deletes.  
Variants: `sku` unique, `barcode` unique, `(product_id,status)`.

**Risk at scale:** `listForStaff` search uses `LIKE %q%` on name/slug — cannot use B-tree efficiently; needs fulltext/Meilisearch later.

**Missing for product-level merchandising:** no relation tables for related/upsell (N/A until schema).

## Client-side rendering issues

| Issue | Evidence | Impact |
|-------|----------|--------|
| Client pagination | `DataTable` slices `pageSize=10` after load | Fetches up to API page (often 20–50) then re-pages in browser |
| KPI from loaded rows | ProductDirectory counts from current array | Misleading “Total Products” vs true catalog |
| Local CSV export | `exportCsv()` Blob of loaded rows | Not server export; incomplete under pagination |
| SPA navigation lag | URL updates before paint; empty document mid-nav | Feels slow even when API OK |
| Sequential module loads | Multiple staff fetches on layout/dashboard | Multiplies 1–4s waits |

## Duplicate / redundant requests

- Catalog status tab change reloads full list (expected) but does not pass server `page`.  
- Product editor loads brands + categories + product separately (acceptable).  
- CMS page list embeds sections then Visual builder reloads page+sections again.

## Recommendations (measurable)

| # | Change | Expected effect |
|---|--------|-----------------|
| 1 | Slim list resources (no full variants/sections) | −50–80% payload; fewer joins |
| 2 | Wire DataTable to server `page`/`per_page`/`sort` | Stable latency as rows grow |
| 3 | Add list indexes / fulltext for `q` | Search &lt; 100ms at 100k SKUs |
| 4 | Prefer Octane/queue workers over single-threaded serve in staging | Cut 1–4s PHP overhead observed |
| 5 | HTTP caching / ETag for taxonomy lists | Brands/categories warm &lt; 50ms |
| 6 | Skeleton loaders + cancel stale fetches | Perceived performance |
| 7 | Do not compute KPIs from page rows | Dedicated summary endpoints |

## Module latency checklist (browser credentials, cold → warm)

| Module API | Cold ms | Warm ms | Bytes | Notes |
|------------|--------:|--------:|------:|-------|
| Products | 4264 | 1418 | 12956 | Over-fetches variants |
| Orders | 4047 | — | 557 | Empty set still slow HTTP |
| Customers | 11590 | 2445 | 1292 | Worst cold outlier |
| Categories | 4838 | — | 1267 | Tiny payload, high overhead |
| Brands | 8273 | 1907 | 1045 | Same |
| CMS pages | 1861 | 1918 | 9895 | Sections embedded |
| Inventory balances | 1181 | — | 1442 | |
| Campaigns | 1863 | — | 643 | |

**Conclusion:** Fix **HTTP/app overhead + list shaping + server pagination** before chasing micro-SQL at seed scale. Re-measure at ≥10k products / ≥50k orders in M3.
