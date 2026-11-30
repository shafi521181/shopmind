# COM-1 final report

Checkpoint: order fulfillment, warehouse operations, manual dispatch, and COD collection. Stop after COM-1. Nothing was deployed, committed, or reset. AI-1 was not started.

## 1. Contracts reused

`Order`, `OrderItem`, `InventoryReservation`, `InventoryBalance`, `ReservationService`, allocations, pick tasks, packages, shipments, tracking events, `CodService` collection and remittance, `ReturnService`, and the existing staff order and COD routes. Confirmation is a timestamp, not a new status. Queue labels are filters.

## 2. New APIs

- `POST /api/v1/staff/orders/{orderNumber}/confirm`
- `POST /api/v1/staff/orders/pick-tasks/{pickTask}/start`
- `POST /api/v1/staff/cod/collections/{collection}/reverse` (`finance.manage`)

Dispatch now accepts an optional `tracking_number`. Admin list accepts `queue`.

## 3. Confirmation

Staff and time are stored. A second confirm is a no-op. Cancelled, delivered, and returned orders are rejected. Missing address, shipping method, or covering reservation is rejected. Status is not changed by confirm alone.

## 4. Allocation

Requires confirmation and the order warehouse. Quantity must be the full open-to-allocate amount. A second call returns `nothing_to_allocate`. On-hand is not decremented. Insufficient or missing reservation is rejected.

## 5. Picking

Start and complete are staff-stamped. Picked quantity must equal requested quantity. Bin is shown only when the balance has one.

## 6. Packing

Packed quantity must equal picked quantity. A package code and optional weight are stored. No label and no tracking number are invented.

## 7. Shipment

Manual carrier code and an optional staff tracking number. No tracking URL and no courier booking. A second dispatch returns the existing shipment.

## 8. Stock

One `convertToFulfillment` on full dispatch. Idempotency key `dispatch-{shipmentId}-{orderItemId}`. Short on-hand rolls back with `fulfillment_blocked`. Cancel releases the reservation.

## 9. Delivery

Requires a dispatched shipment. Writes a real delivered tracking event and sets order status `delivered` when fulfillment is fulfilled. Payment is unchanged.

## 10. COD

Full collection records amount, time, collector, and courier reference, then sets payment `paid`. Partial collection leaves payment pending. Duplicate and over-amount collections are rejected. Reversal requires `finance.manage` and a reason, and is blocked after a remittance item. Merchant settlement remains the existing remittance reconcile step. The browser collection is the test record `TEST-COURIER-COM1` for 205000 minor. No remittance was created.

## 11. Payment correctness

Delivery left `ORD-20261120-PCUINBCS` pending. Payment became paid only after the test collection. `ORD-20261120-SF3RET1` is still pending. Generic COD payment-status override returns `cod_collection_required`.

## 12. Partial fulfillment

Partial allocate, pick, pack, and ship return `partial_fulfillment_unsupported`. Partial COD collection remains allowed and does not mark the order paid.

## 13. Returns

7-day window unchanged. Unshipped quantity cannot be returned. A return request does not capture pending COD and does not restock by itself.

## 14. RBAC

`orders.manage` for fulfillment and collection. Extra `finance.manage` for reversal. Customer confirm is 403. Anonymous confirm is 401. Support reversal is 403.

## 15. Browser

See `com-1-browser-tests.md`. Isolated guest order `ORD-20261120-PCUINBCS` was confirmed, allocated, picked, packed, dispatched, delivered, and given one simulated collection in Admin. Guest tracking showed the recorded events.

## 16. Automated tests

First combined run of `Com1FulfillmentOperationsTest|FulfillmentFlowTest|M6CommerceOperationsTest|PaymentCodShippingReturnTest|CartCheckoutOrderTest`: 4 failed, 25 passed.

Failures fixed without changing `ReservationService`:

- M6 reservation call now passes `idempotency_key`.
- COM-1 checkout helper flushes headers and reuses the default warehouse.
- Payment assertions read the enum `value`.
- Cancel-under-test uses the staff cancel route.

Re-run of the previously failing COM-1 class plus the M6 notes test: 9 tests, 133 assertions, passed. `Com1FulfillmentOperationsTest` is 8 tests. In the first run, `CartCheckoutOrderTest` (9), `FulfillmentFlowTest` (1), and `PaymentCodShippingReturnTest` (7) already passed. That whole filter was not run again after the fixes.

Admin `tsc -b` passed on the second run (queue ids are a const tuple). Admin Vitest: 33 files, 129 tests passed. No new admin unit test was added; the order screen was checked in the browser.

The allocation test is a second request after the first allocation, with `lockForUpdate` in the service. Two PHP processes were not run against MySQL.

## 17. Performance

Apache, OPcache, port 8001, and `Env::disablePutenv()` were not changed. The order list stays on `AdminOrderListResource` plus the warehouse name. Fulfillment relations load on order detail. The P1 load test was not repeated.

## 18. Remaining blockers

- AI-1 is not started. The assistant still uses fixtures, and WhatsApp, Messenger, and Instagram providers remain unavailable.
- SSLCommerz and bKash credentials are empty. Do not activate them.
- No live courier. Tracking URLs cannot be generated honestly.
- COD merchant settlement still needs a real remittance reconciliation. The test collection is not a settlement.
- Partial fulfillment needs a stock policy before it can be enabled.
- Redis is not available in this environment.
- Package dimensions and bin assignment on checkout reservations are absent.
- Storefront track page still shows the pre-existing Next.js issues badge. It was not diagnosed in this checkpoint.

Production readiness also still depends on payment credentials, a real carrier decision, and a remittance operating procedure. Those are outside COM-1.
