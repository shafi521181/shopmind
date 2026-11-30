# Phase 15 — Inventory, Warehouse & Procurement Engine

**Date:** 2026-11-16  
**Source of truth:** MySQL `inventory_balances` + append-only `inventory_movements`  
**STOP after this phase.**

## Available-to-sell

```
available_to_sell = on_hand - reserved - damaged - quarantine - blocked
```

- `incoming` (from submitted POs) is **never** sellable.
- Goods receipt converts `incoming → on_hand`.

## Classifications

| Bucket | Sellable? |
|--------|-----------|
| on_hand (free portion) | yes (minus reserved/classified) |
| reserved | held for cart/checkout/order |
| damaged | no |
| quarantine | no |
| blocked | no |
| incoming | no (expected receipts) |

## Concurrency

- All stock mutations run in `DB::transaction` with `lockForUpdate()` on balance rows.
- Reservations / GRNs / transfers / fulfillments accept `idempotency_key` to prevent double application.
- Failed transactions roll back completely — no partial stock changes.

## Workflows

1. **Reserve** → increases `reserved` if available ≥ qty  
2. **Release / expire** → decreases `reserved`  
3. **Convert (fulfill)** → decreases `reserved` and `on_hand`  
4. **PO submit** → increases `incoming` only  
5. **GRN** → decreases `incoming`, increases `on_hand`  
6. **Transfer ship/receive** → `transfer_out` / `transfer_in` movements  
7. **Adjustments** ≥ 50 abs units require `inventory.approve` unless actor already has it  
8. **Cycle counts** post variances as adjustments  
9. **Events** written to `integration_events` outbox  

## APIs

Prefix: `/api/v1/staff/inventory/*`  
Auth: Sanctum + `inventory.manage` (approvals also need `inventory.approve`)

| Area | Endpoints |
|------|-----------|
| Warehouses / bins | CRUD-ish |
| Balances / reorder | list, show, patch reorder |
| Reservations | create, release, convert, expire-due |
| Adjustments | create, reclassify, approve, reject |
| Transfers | create, ship, receive, cancel |
| Suppliers / POs / GRNs | procurement |
| Cycle counts | create, post |
| Alerts / replenishment | list, acknowledge, suggestions |
| Movements | append-only ledger read |

## Schema deltas

Migration `2026_11_16_051300_enhance_inventory_for_phase_15`:
- balance classifications + reorder fields
- reservation / movement / PO / GRN / transfer idempotency
- `inventory_adjustments`, `cycle_counts`, `cycle_count_lines`, `inventory_alerts`

## Verification

| Check | Result |
|-------|--------|
| `php artisan migrate` | `2026_11_16_051300_enhance_inventory_for_phase_15` applied |
| Inventory + concurrency tests | 11 passed (oversell prevented; idempotent reserve/GRN) |
| `php artisan test` | **51 passed** (238 assertions) |

**Phase 15 complete. Stop here — do not start Phase 16+.**
