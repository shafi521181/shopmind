# COM-1 shipping and delivery

There is no live courier booking on this path. Do not use the older Register/Sync shipment controls as a substitute. Dispatch is manual.

## Dispatch

`POST /api/v1/staff/orders/shipments/{shipment}/dispatch` accepts an optional `tracking_number` (max 64). The value is stored only when the staff member supplies it. `tracking_url` is not set.

If the shipment is already `shipped`, the same shipment is returned and stock is not moved again.

If any line would remain unshipped after this shipment, the response is `partial_fulfillment_unsupported`.

A full dispatch requires an active reservation and calls `ReservationService::convertToFulfillment` once, with idempotency key `dispatch-{shipmentId}-{orderItemId}`. It increments `quantity_shipped`, marks allocations fulfilled, sets shipment `shipped` with `dispatched_at` and `shipped_at`, writes a tracking event `dispatched`, and sets order shipping status `shipped`. When fulfillment becomes `fulfilled`, order status becomes `shipped`.

The browser shipment used carrier code `manual` and staff-entered tracking number `COM1-MANUAL-1`. `tracking_url` stayed null.

## Delivery

`POST /api/v1/staff/orders/shipments/{shipment}/deliver` requires shipment status `shipped`, `in_transit`, or `delivered`. It sets `delivered_at`, writes a tracking event `delivered` using the staff note or "Delivered to recipient", and sets shipping status `delivered`. When fulfillment is `fulfilled`, order status becomes `delivered`.

Delivery does not change payment status.

Customer and guest tracking read these stored timeline and tracking-event rows. They do not add steps that were not recorded.
