# Checkpoint M6 — Orders

## Implemented & Verified

- **Order Directory (`OrderDirectoryPage`):** M3 server-side pagination, search, status/payment/fulfillment/date filters, authoritative KPIs.
- **Order Detail Workspace (`OrderDetailPage` + `AdminOrderController@show` + `OrderResource`):**
  - Customer details + clickable link to Customer 360°
  - Shipping & billing snapshots + customer note
  - Pricing breakdown (subtotal, discount/coupon, shipping, tax, total)
  - Line items with allocated/shipped/unit/line-total columns
  - **Internal Notes (`order_notes`):** `POST /staff/orders/{orderNumber}/notes` + timeline/author attribution
  - **Packing Slip / Invoice Summary:** `GET /staff/orders/{orderNumber}/packing-slip` drawer + print button
  - **Returns Quick-Select:** `order.returns` rendered inline + `GET /staff/returns` index endpoint + `ReturnController@show` IDOR guard fixed for customers
  - **Payment Guards:** `POST /staff/orders/{orderNumber}/payment-status` now requires `finance.manage` (`Support` gets `403`), rejects `paid` on `cancelled` orders, and rejects `refunded` on unpaid orders. Payment attempt reconciliation button (`POST /staff/payments/attempts/{attempt}/reconcile`) and COD status lookup (`GET /staff/cod/orders/{orderNumber}`) wired.
