# Checkpoint M3 — Architecture

## Goal

Upgrade Admin list surfaces from client-side pagination of over-fetched payloads to a reusable **server-side DataTable** stack with slim list DTOs, allowlisted sort/filter/search, and measured SQL/API behavior.

## Shared frontend stack

| Piece | Path | Role |
| --- | --- | --- |
| `useServerTable` | `admin/src/hooks/useServerTable.ts` | Debounced search, abortable fetch, URL query persistence, page/sort/filter state |
| `useDebouncedValue` | `admin/src/hooks/useDebouncedValue.ts` | 320ms search debounce |
| `unwrapPaginator` | `admin/src/lib/paginator.ts` | Normalize ResourceCollection + nested LengthAwarePaginator envelopes |
| `DataTable` server mode | `admin/src/components/ui/DataTable.tsx` | When `server` prop is set: no local sort/filter/page; page size selector; error/retry |
| `Pagination` | `admin/src/components/ui/Pagination.tsx` | Server/client mode label + optional page sizes |
| `apiClient` signal | `admin/src/services/api-client.ts` | AbortSignal support for stale-request cancellation |

## Backend list contract

- Prefer Laravel paginator meta: `current_page`, `last_page`, `per_page`, `total`, `from`, `to`.
- Slim resources for Products/Orders: `AdminProductListResource`, `AdminOrderListResource`.
- Allowlisted `sort` + `dir` only (never raw column interpolation).
- Cap `per_page` at **100** (allowed UI sizes: 10 / 25 / 50 / 100).
- Stable secondary order by `id`.
- Summary endpoints for authoritative KPI counts (not derived from a single page).

## Modules wired in M3

| Module | Server page | Slim DTO | Search | Filters | Summary |
| --- | --- | --- | --- | --- | --- |
| Products | Yes | Yes | Yes | status, category, brand, stock, price, dates | `/products/summary` |
| Orders | Yes | Yes | Yes | status, payment, fulfillment, dates | `/orders/summary` |
| Customers | Yes | Profile-only load | Yes | lifecycle, registered dates | `/crm/customers/summary` |
| CMS Pages | Yes | `withCount(sections)` | Yes | status, workflow | — |
| Brands | Yes | BrandResource | Yes | — | — |
| Categories | Deferred | Full tree still | — | — | Tree UI needs full graph |
| Attributes / Inventory / Promotions / Media / Articles | Partial API | Existing | Varies | Varies | See other-modules doc |

## Compatibility

- M2 visual system (tokens, BulkActionBar, KPI cards, shell) preserved.
- Existing mutation/detail routes unchanged.
- Client-mode DataTable still works for screens not yet converted.
