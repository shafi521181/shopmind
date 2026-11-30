# COM-1 allocation

`POST /api/v1/staff/orders/{orderNumber}/allocate` requires `orders.manage`.

## Rules

- The order must have `confirmed_at` and `warehouse_id`.
- Cancelled, delivered, and returned orders are rejected.
- The warehouse is the reservation warehouse already stored on the order. Staff do not pick a different warehouse in this step.
- Requested quantity must equal `quantityOpenToAllocate()`. Any other quantity returns `partial_fulfillment_unsupported`.
- An active reservation must cover the quantity already allocated plus the new quantity. Otherwise the response is `insufficient_stock` or `reservation_required`.
- If every line is already allocated, the response is `nothing_to_allocate`.
- The call does not decrement on-hand and does not write a second reservation.
- A `placed` or `paid` order moves to `fulfilling`. A timeline row records the staff user.

`POST /api/v1/staff/orders/allocations/{allocation}/reverse` decrements `quantity_allocated` and releases the active checkout reservation. That is stronger than undoing only the allocation row.

Variant inventory stays on the reservation and balance for that variant. The browser order allocated variant 17, SKU `QA-LINEN-BLACK-S`, quantity 1, at Dhaka Main DC.
