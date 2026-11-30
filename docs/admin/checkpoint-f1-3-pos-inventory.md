# Checkpoint F1.3 — POS Inventory

POS uses the shared inventory services only. There is no POS stock table, no direct `on_hand` edit in the sale path and no fork of the reservation logic.

## Stock authority

- Each register has a `warehouse_id`. Every POS stock figure comes from `inventory_balances` for that warehouse, through `InventoryBalance::available()` (`on_hand − reserved − damaged − quarantine − blocked`; incoming PO stock is never sellable). This covers the grid badges, the variant combinations, the cart line `available` value and the checkout validation.
- A register without a warehouse returns `422 warehouse_missing`, never a guess.
- Grid and selector stock are display hints. The authoritative check runs again on add, on quantity change and at checkout.

## Movement path

| Event | Service | Movement | Idempotency key |
|-------|---------|----------|-----------------|
| Add / update a cart line | `BalanceService::assertAvailable` under `lockOrCreate` | none (validation only) | — |
| Hold a cart | — | none. **Held carts do not reserve stock.** | — |
| Checkout, reserve | `ReservationService::reserve` (owner `order`) | `reserve` (Δ0, `reserved` +qty) | `mov-reserve-pos-order-{order}-variant-{variant}` |
| Checkout, hand-off | `ReservationService::convertToFulfillment` | `consume` (Δ −qty; `on_hand` and `reserved` both −qty) | `mov-consume-pos-ful-{reservation}` |
| Return (restock) | `MovementLedger::append` (`MovementType::Return`) | `return` (Δ +qty) | `pos-ret-{return ref}-{variant}` |
| Same-price exchange (API only) | `assertAvailable` + `MovementLedger` | `consume` (Δ −qty) on the exchange variant | `pos-ex-{return ref}-{variant}` |

Checkout and returns each run in one DB transaction, so a failure leaves no movement behind. The ledger dedupes on the idempotency key, so a retried request cannot double-move stock.

## Evidence

### Automated (`F1_3PosTerminalTest`)

- `test_search_filters_paginate_and_report_register_stock`: the Panjabi card reports `available` 8, the sum of its variants in the register warehouse (5 + 0 + 3).
- `test_cart_quantity_remove_clear_and_stock_validation`:
  - repeated scans merge into one line;
  - quantity 21 against 20 in stock returns `insufficient_stock`, and quantity 0 is rejected;
  - a line from another cart returns 404;
  - remove and clear work, and clear is audited.
- `test_variant_selector_exposes_axes_stock_and_rejects_unavailable`: the out-of-stock Black/L reports 0 and is rejected with `insufficient_stock`; an inactive White/M is rejected with `variant_unavailable`.
- `test_cash_sale_revalidates_totals_is_idempotent_and_moves_stock`: Black/M goes from 5 to 3 after selling 2; `reserved` is back to 0 and a negative movement exists. The idempotent replay does not move stock again.
- `test_hold_resume_and_void`: holding a cart leaves `reserved = 0`.
- `test_returns_are_cumulative_prorated_and_ledgered`:
  - 3 mugs sold, then returns of 2 and 1 give exactly **2** `return` ledger rows summing +3;
  - `on_hand` is back to 20 and matches the ledger;
  - a third return is rejected.

### Dev DB after browser acceptance (read via `php artisan tinker`)

Sale RCPT-20261118-6YCVCNZB: 2 × F13QA-MUG and 1 × F13QA-PJ-BLK-M. Return PR-GZRNYNIHQW: 1 × F13QA-MUG.

**F13QA-MUG** (variant 25, warehouse 1), now `on_hand` 11, `reserved` 0:

| id | type | Δ | after | idempotency key |
|----|------|---|-------|-----------------|
| 8 | receive | +12 | 12 | `f13-qa-recv-F13QA-MUG` (QA stock receipt) |
| 11 | reserve | 0 | 12 | `mov-reserve-pos-order-1-variant-25` |
| 12 | consume | −2 | 10 | `mov-consume-pos-ful-1` |
| 15 | return | +1 | 11 | `pos-ret-PR-GZRNYNIHQW-25` |

**F13QA-PJ-BLK-M** (variant 26), now `on_hand` 3, `reserved` 0:

| id | type | Δ | after | idempotency key |
|----|------|---|-------|-----------------|
| 9 | receive | +4 | 4 | `f13-qa-recv-F13QA-PJ-BLK-M` |
| 13 | reserve | 0 | 4 | `mov-reserve-pos-order-1-variant-26` |
| 14 | consume | −1 | 3 | `mov-consume-pos-ful-2` |

**Untouched variants:**

- **F13QA-PJ-WHT-M** keeps `on_hand` 2 (receive only). It was never sold.
- **F13QA-PJ-BLK-L** has no balance row at all, which is why it shows as out of stock in the variant selector.

Every balance equals the sum of its ledger deltas, and no `reserved` quantity is left behind.

## Known gaps

- Held carts hold no stock. Another sale or a web order can take the units, which is caught on resume and at checkout.
- Open carts are not voided when their shift closes. They hold no stock and can no longer be checked out (the shift is closed), but they stay as `open` rows. Dev cart #2 is an example.
