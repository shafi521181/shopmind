# Phase 16 — Cart, Checkout, Order & Fulfillment Engine

**Date:** 2026-11-16  
**STOP after this phase.**

## Critical invariants

| Rule | Implementation |
|------|----------------|
| Never trust browser totals | `CartPricingService::recalculate()` is sole total authority |
| Never confirm unavailable inventory | Checkout start + submit call `assertInventoryAvailable`; submit reserves with `lockForUpdate` |
| Never duplicate orders on retry | Checkout `idempotency_key` unique; submit returns existing `order_id` |
| Never mark payment success from frontend redirect | `payment_attempts.status=initiated`; `payment_status=pending` until admin/webhook |
| Payment ≠ fulfillment | Independent `payment_status`, `fulfillment_status`, `shipping_status` |

## Available-to-sell at checkout

Uses Inventory Phase 15 balances. Reservations owned by `order` after placement.

## Flows

1. **Cart** — guest `X-Cart-Token` or authenticated; merge on `/cart/merge`
2. **Checkout session** — contact + address + shipping quote + inventory check
3. **Submit** — reprice → reserve → order + items → payment attempt initiated → cart converted
4. **Cancel** — only if payment pending/failed and unfulfilled; releases reservations
5. **Fulfillment** — allocate → pick → pack → dispatch (consumes reservation) / exception / reverse

## APIs

| Prefix | Audience |
|--------|----------|
| `/api/v1/cart/*` | Guest + auth |
| `/api/v1/checkout/*` | Guest + auth |
| `/api/v1/customer/orders/*` | Customer |
| `/api/v1/staff/orders/*` | `orders.manage` |

## Schema deltas

Migration `2026_11_16_051400_enhance_cart_checkout_order_fulfillment_phase_16`  
+ `fulfillment_allocations`, `pick_tasks`, `pick_task_lines`  
+ coupon discount fields; order shipping_status / idempotency; item qty tracking

## Verification

| Check | Result |
|-------|--------|
| `php artisan migrate` | `2026_11_16_051400_enhance_cart_checkout_order_fulfillment_phase_16` applied |
| Commerce tests | 8 passed (idempotent submit, no oversell, cancel releases, fulfillment pipeline) |
| `php artisan test` | **59 passed** (304 assertions) |

**Phase 16 complete. Stop here — do not start Phase 17+.**
