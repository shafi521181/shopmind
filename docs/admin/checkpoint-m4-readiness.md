# Checkpoint M4 — Readiness

## M3 exit criteria

- [x] Shared server DataTable architecture
- [x] Slim list DTOs for products/orders
- [x] Products / Orders / Customers directories upgraded
- [x] Priority CMS pages + brands
- [x] Verified product bulk status via existing API
- [x] Measured SQL/payload baseline + results docs
- [x] Feature + unit + admin build verification
- [x] Explicit deferrals documented

## Recommended M4 themes (do not start without approval)

1. **Route-level code splitting** for Admin (bundle still ~693 kB)
2. **Category dual API** — slim picker list vs full tree editor
3. **Inventory / Promotions / Articles / Media** full `useServerTable` parity
4. **HTTP performance hardening** — session/auth path, response caching headers for staff lists where safe
5. **Column visibility prefs** + saved views
6. **Server-side export jobs** for large catalogs
7. **Synthetic large-catalog seed** for real p50/p95 targets

## Blockers for M4

None from M3 completeness. Requires explicit product approval to begin.

## STOP

**Do not start M4 without approval. Do not deploy.**
