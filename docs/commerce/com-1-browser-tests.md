# COM-1 browser acceptance

Date: 2026-11-20. Admin `http://127.0.0.1:5174` signed in as Demo Admin. API `http://127.0.0.1:8001` health 200. Storefront `http://127.0.0.1:3000`.

The order was created through checkout as a guest. It was not produced by editing an older order.

`ORD-20261120-PCUINBCS`. Guest email `com1-browser@example.com`, phone `01700000077`, Dhaka, variant 17 `QA-LINEN-BLACK-S` qty 1. Subtotal 199000, shipping 6000, total 205000 minor. Warehouse Dhaka Main DC. Shipping method `standard`. Payment method `cod`. Payment attempt `PAY-YWLBBJM88CWQ` started as `initiated`.

| Check | Result |
| --- | --- |
| A. Visible in Admin | Yes. Opened from the order directory. |
| B. Confirm | Timeline `confirmed_at` by Demo Admin. Status stayed `placed` until allocation. |
| C. Allocate | Reserved warehouse. Status became `fulfilling`. Second allocation is covered by PHPUnit, not repeated in the browser. |
| D. Pick | Pick task started and completed 1/1. Bin not assigned. |
| E. Pack | Carrier `manual`, weight 250 g. Package `PKG-ORD-20261120-PCUINBCS`. Shipping `ready`. |
| F. Dispatch | Tracking number `COM1-MANUAL-1` typed by staff. `tracking_url` null. Status `shipped`. |
| G. Stock | Line reservation status `consumed`, quantity 1, `quantity_shipped` 1. Shared balance after the flow: on-hand 7, reserved 3 (other open reservations). |
| H. Delivery | Note "Delivery confirmed in Admin". Status `delivered`. Payment still pending at that moment. |
| I. Customer tracking | Guest track page and API show delivered, the three recorded events (packed, dispatched, delivered), and `COM1-MANUAL-1`. Street address is absent. Wrong phone `01700000000` returned 404. |
| J. COD collection | Test record only. Amount 205000, reference `TEST-COURIER-COM1`, collector Demo Admin. Record collection then disabled. |
| K. Payment | `pending` until collection, then `paid` with timeline "COD collected". |
| L. Reconciliation | Collection is `collected`. No remittance was created, so merchant settlement stays open. |
| M. Return eligibility | Not submitted in the browser. PHPUnit: 422 before ship, 201 after delivery without capturing pending COD. This order is now inside the 7-day window with quantity shipped 1. |
| N. Unauthorized | Anonymous confirm returned 401. Customer confirm and support reversal are PHPUnit 403. |
| O. Mobile | 390×844 on the Delivered queue. Both delivered rows remained readable: this order `delivered / paid / fulfilled / BDT 2,050.00`, and `ORD-20261120-SF3RET1` `delivered / pending / fulfilled`. Device metrics were cleared. |
| P. Console | Admin order directory had no Vite error overlay. The storefront track page showed the existing Next.js issues badge. Its contents were not opened. Console history from before the check was not captured. |

Delivered queue (`orders_queue=delivered`) listed only `ORD-20261120-PCUINBCS` and `ORD-20261120-SF3RET1`. Summary counts stayed Total 6, Placed 3, Delivered 2, Cancelled 0.

`ORD-20261120-SF3RET1` was not modified. Its payment remains pending.

Register/Sync shipment was not used. No remittance was posted. No return was submitted from the browser.
