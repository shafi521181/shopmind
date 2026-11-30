# COM-2 readiness audit

Read only. No commerce code, payment accounting, inventory accounting, or live gateway was changed. No order was created in this checkpoint. Evidence is the existing COM-1 reports plus the CAT-2.2 sqlite suite, which executed the commerce feature tests. A browser checkout was not opened.

## Cart

`CartCheckoutOrderTest` passed: guest add recalculates server totals, cart merge on authentication, staff session does not own a guest cart, and coupon validation is part of the idempotent checkout test. Price authority is the server cart, not a client-supplied total. This suite does not prove browser cart persistence across a real refresh.

## Checkout

The same class passed checkout rejection when inventory is unavailable, idempotent submit, and an in-process simultaneous checkout that does not oversell. Two operating-system processes were not raced against MySQL. COM-1 already recorded that limit for allocation.

Shipping and billing addresses are required by the existing checkout and by COM-1 confirmation, which rejects a missing address. Delivery fees come from the existing quote service. Tax was not re-measured as a separate calculation.

## Orders

Order placement, customer ownership, guest tracking, and staff fulfillment are covered by `CartCheckoutOrderTest`, `CustomerAccountAccessTest`, `Com1FulfillmentOperationsTest`, and `FulfillmentFlowTest`. All of those classes passed in this sqlite run.

COM-1 status rules still hold in code and in those tests: confirm stores staff and time and does not change status by itself; cancelled, delivered, and returned orders are rejected; partial allocate, pick, pack, and ship return `partial_fulfillment_unsupported`.

## Inventory

Checkout reserves. On-hand is not decremented until a full dispatch calls `convertToFulfillment` once. Cancel releases an active reservation. A second dispatch does not move stock again. Dispatch when on-hand cannot cover the reservation rolls back with `fulfillment_blocked`. Those assertions passed. Available quantity remains on-hand minus reserved.

Import still does not write inventory. That catalog rule was not used to change stock.

## Payments

COD collection is a separate staff action from delivery. A second full collection is rejected. Generic payment status cannot mark COD paid. Sandbox webhook replay is idempotent and card data is stripped. An invalid signature is rejected. Online initiation uses the sandbox label. SSLCommerz stays unavailable without credentials, and the adapter test for that refusal passed. bKash and SSLCommerz contract tests also passed in sqlite. No live gateway was connected and no credential was added.

## Shipping

`test_sandbox_shipping_tracking_is_labeled_fictional` and `test_serviceability_endpoint` passed. COM-1 dispatch still stores a staff-entered carrier code and optional tracking number. `tracking_url` is not invented. There is no live courier booking.

## Authorization

Anonymous confirm is 401 and a customer confirm is 403 in `Com1FulfillmentOperationsTest`. Customers see only their own orders. Guest tracking with bad credentials is rejected and rate limited. Support COD reversal still requires `finance.manage`. Admin button hiding is not the authorization boundary.

## What this audit does not certify

A fresh browser walk of cart, checkout, and payment. Two-process inventory races on MySQL. Live SSLCommerz, bKash, or a courier. Merchant remittance as a completed settlement. Partial line fulfillment. Package dimensions and checkout bin assignment. Public launch.
