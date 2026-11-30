# Checkpoint M3 — Bulk Actions

## Products (verified)

| Action | Mechanism | Notes |
| --- | --- | --- |
| Publish selected | `POST /staff/catalog/products/bulk` with `fields.status=published` | Requires `catalog.manage`; async job + idempotency key |
| Archive selected | Same bulk endpoint | Confirmation via busy state + toast |
| Export selected | Client CSV of selected **loaded** rows | Not a server export job |
| Delete | Single-row only (ConfirmDialog) | Bulk delete **not** added (unsafe / unsupported) |

Partial failure reporting follows existing bulk job status APIs (`getBulkJob`). Directory toasts job acceptance; detailed job UI remains on Bulk Operations page.

## Orders

- Bulk bar: **Open** selected order only
- No bulk cancel / status change (unsafe)

## Customers

- Bulk bar: **Open 360** only
- Lifecycle changes remain single-customer authorized endpoints

## CMS Pages

- Row-level submit / approve / publish / archive / duplicate (permission gated)
- No multi-select bulk publish toolbar in M3

## Audit

- Product publish/archive/delete continue to use existing catalog audit events
- Bulk job path retains ProcessCatalogBulkUpdateJob auditing as previously implemented
