# COM-1.1 inventory reconciliation

Accounting used by the code: available = max(0, on_hand - reserved - damaged - quarantine - blocked). Allocation and picking do not decrement on-hand. Dispatch `convertToFulfillment` decrements reserved and on-hand once, keyed by `dispatch-{shipmentId}-{orderItemId}`.

## Global checks

- Negative `on_hand` or `reserved`: 0 rows.
- Before the browser order, reserved quantities matched the sum of active reservations. No orphan consume sample was returned by the read-only probe.
- No historical row was deleted or rewritten to force a balance.

## Variant 17 (QA linen used by the browser order)

Before dispatch of `ORD-20261120-H5XTSFNV`: on-hand 7, reserved 3.

After that dispatch (movement id 56, `2026-11-20 14:28:57`):

- Type `consume`, delta -2, `quantity_after` 5
- Idempotency key `mov-consume-dispatch-6-38`
- Balance id 4: on-hand 5, reserved 3, damaged/quarantine/blocked/incoming 0
- Active reservations: 2 rows, quantity 3. Reserved still equals active quantity
- Consumed reservations: 2 rows, quantity 3 (the earlier COM-1 consume of 1 plus this order’s 2)

The other active reservations on variant 17 were not released. The on-hand drop of 2 is this order’s single dispatch conversion.

## Discrepancy left untouched

`ORD-20261120-KMWR1EMU` is `payment_status=paid` while its COD collection is still due, `amount_collected` 0, and no courier code. Timeline note: “Admin verified payment update” at 2026-11-20 11:51:15, before the COM-1 COD guard. It is not collected cash and has no remittance.

Proposed correction, not applied: an authorized finance user sets payment back to pending with an audit, only after explicit approval.

## Test catalog containment

The race harness published 30 products named `COM11 Race%`. They appeared at the top of the live shop. Those rows were set to `draft` (30 rows updated). They were not deleted. This is containment of this checkpoint’s fixtures, not a repair of historical stock.
