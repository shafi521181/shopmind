# COM-1 audit

Date: 2026-11-20. Scope: reuse the existing Laravel order, inventory, fulfillment, shipment, and COD payment models. No second fulfillment architecture.

## Order contract

`OrderStatus`: `placed`, `paid`, `fulfilling`, `shipped`, `delivered`, `cancelled`, `returned`.

`FulfillmentStatus`: `unfulfilled`, `partial`, `fulfilled`, `cancelled`.

`ShippingStatus`: `pending`, `ready`, `shipped`, `in_transit`, `delivered`, `failed`.

There is no order status named confirmed, ready for picking, packing, or ready for dispatch. Confirmation is `orders.confirmed_at` and `orders.confirmed_by` (migration `2026_11_20_200000_add_order_confirmation_columns`, applied to the development database). Shipping `ready` means packed and not yet dispatched. Order `fulfilling` is set when reserved stock is allocated.

Checkout already sets `warehouse_id` from the cart warehouse and reserves stock. Placement does not decrement on-hand.

## Inventory

`ReservationService::reserve` holds quantity against a warehouse balance. `convertToFulfillment` decrements `reserved` and `on_hand` once and writes one consume movement. A consumed reservation is returned as-is. If `on_hand` or `reserved` cannot cover the reservation, the conversion throws `fulfillment_blocked` and rolls back.

Cancellation releases active reservations. `OrderItem::quantityOpenToAllocate()` is `quantity - quantity_allocated - quantity_cancelled`. `quantityOpenToFulfill()` still subtracts shipped and cancelled only.

## Fulfillment models already present

Allocations, pick tasks and lines, packages (`package_code`, `weight_grams`), shipments (`carrier_code`, `tracking_number`, `tracking_url`, packed/dispatched/shipped/delivered timestamps), and tracking events. Pick lines can store `warehouse_bin_id`. Package dimensions are not columns. No live courier booking is wired into this path.

## Payments and returns

COD checkout creates a payment attempt in `initiated` and `payment_status` `pending`, plus a COD collection in `due`. `CodService::recordCollection` marks the order paid only when the collected amount covers `amount_due`. Remittance create/reconcile is a later settlement step and was not changed.

Returns stay on the SF-3 rules: returnable quantity is shipped minus cancelled minus open returns, window `shopmind.commerce.returns.window_days` (7), fulfillment must be `fulfilled` or `partial`.

## Staff routes reused

Under `auth:sanctum`, `account.active`, `staff:orders.manage`:

- `POST /api/v1/staff/orders/{orderNumber}/allocate`
- `POST /api/v1/staff/orders/{orderNumber}/pick-tasks`
- `POST /api/v1/staff/orders/pick-tasks/{pickTask}/complete`
- `POST /api/v1/staff/orders/{orderNumber}/pack`
- `POST /api/v1/staff/orders/shipments/{shipment}/dispatch`
- `POST /api/v1/staff/orders/shipments/{shipment}/deliver`
- `POST /api/v1/staff/orders/allocations/{allocation}/reverse`
- `GET /api/v1/staff/cod/orders/{orderNumber}`
- `POST /api/v1/staff/cod/collections/{collection}/collect`
- remittance create and reconcile

## Gaps closed in COM-1

- Confirmation was only implied by moving status. It is now an audited timestamp.
- Allocation used open-to-fulfill quantity and could allocate the same line twice. It now uses open-to-allocate and rejects a second allocation.
- Partial pick, pack, and ship could leave stock and status inconsistent. Those operations are rejected.
- Dispatch could ship without converting the reservation. A full dispatch now converts once.
- Generic payment-status could mark COD paid. That transition is rejected.
- A collected COD row could be collected again. A second collection is rejected.
- Reversal of a collection had no audited staff action.

## Gaps left open

- No live courier. Carrier code and tracking number are staff-entered. `tracking_url` stays null.
- Bins exist, but checkout reservations on the browser order had no bin.
- Package dimensions are unsupported.
- Partial line fulfillment remains unsupported because stock conversion is per full line.
- Merchant settlement is a remittance, not the collection event. The browser test did not create a remittance.
- Concurrent allocation was proven by a second locked call, not by two OS processes against MySQL.
