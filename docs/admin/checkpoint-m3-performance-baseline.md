# Checkpoint M3 — Performance Baseline

Measured **2026-11-17** on local Laragon MySQL via `backend/scripts/m3_list_benchmark.php` (CLI bootstrap — **excludes** HTTP, Sanctum/session, and network).

## Dataset sizes (local seed)

| Entity | Count |
| --- | --- |
| Products | 13 |
| Orders | 0 |
| Customers | 1 |
| CMS pages | 3 |
| Brands | 3 |
| Categories | 5 |

## SQL / payload baseline (post-slim list DTOs)

| Module | Rows | Queries | SQL time (ms) | Wall (ms) | Payload (bytes) |
| --- | --- | --- | --- | --- | --- |
| Products (page 25) | 13 | 7 | ~42–55 | ~146–165 | **7296** |
| Orders | 0 | 1 | ~2–13 | ~11–22 | 2 |
| Customers | 1 | 3 | ~4–14 | ~12–35 | 685 |
| CMS pages (`withCount`) | 3 | 2 | ~2–14 | ~5–20 | 2217 |
| Brands | 3 | 2 | ~2–5 | ~2–7 | 772 |
| Categories **full tree** | 5 | 4 | ~6–14 | ~20–42 | 1848 |

## M1 reference (pre-M3 HTTP browser)

From `checkpoint-m1-table-performance.md` (not re-fabricated):

- Staff API **cold**: 1.8–11.5 s
- Staff API **warm**: 1.4–2.4 s
- Product list SQL on seed: ~60 ms / ~5 queries; payload ~12.6 KB (fat resource era)

## Root-cause split (verified)

| Layer | Finding |
| --- | --- |
| Database | Sub-100 ms on seed; not the primary browser latency driver |
| Laravel query shape | Over-fetch (variants/specs/CMS sections) inflated payload + hydrate cost |
| Application / auth | Sanctum + session + middleware dominate end-to-end staff API time (M1) |
| Frontend | Client pagination forced loading larger pages; KPIs computed from page rows only |
| Network | Local; negligible vs auth/app overhead on this environment |

## Indexes before M3

Existing composites already covered filter keys (`status`, `brand_id`, `category_id`, `order_number`, payment/fulfillment).  
Additive M3 indexes for default sorts: `(updated_at,id)` products/CMS, `(placed_at,id)` orders, `(type,created_at)` users — migration `2026_11_18_000001_add_m3_list_sort_indexes`.

## Honest limitation

With only 13 products, SQL p50/p95 cannot be claimed as enterprise-load proof. Targets focus on **payload shape**, **server pagination correctness**, and eliminating full-dataset client paging.
