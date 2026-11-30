# COM-1.1 browser acceptance

Isolated order `ORD-20261120-H5XTSFNV` (order id 43). Customer user id 1 because the existing cart token belonged to that customer. The storefront header showed Sign in. Address used: COM11 Browser, 01700000088, 88 Stability Lane, Dhaka. 2 × QA-LINEN-BLACK-S. Subtotal 398000, coupon F13WEBONLY discount 5000, shipping standard 6000, total 399000 minor. Payment `cod`.

| Step | Status | Evidence |
| --- | --- | --- |
| Open published product and select variant | PASS | Linen variant added from the live PDP |
| Add to live cart | PASS | Line quantity 2. The drawer has no quantity control, so quantity was chosen on the PDP |
| Update quantity | PASS | Quantity was set to 2 before add. A pre-existing mug line was removed with a page-context DELETE so the order contained only the linen |
| Apply coupon | PASS | `F13WEBONLY` applied in the drawer. Cart GET showed discount 5000 |
| Select shipping and COD checkout | PASS | Standard Dhaka. Confirmation page showed the order and “Payment is not collected online” |
| Real order | PASS | `ORD-20261120-H5XTSFNV`, attempt `PAY-1VK5QPPOUP3V` initiated |
| Admin confirm, allocate, pick, pack | PASS | Confirmed 2026-11-20 14:26:39 UTC. Allocated, status `placed → fulfilling`. Pick task 6, 2/2, bin not assigned. Packed, carrier `manual`, weight 200 g, shipping `ready` |
| Dispatch | PASS | Shipment `SHP-624R0S5HIC`, tracking `COM11-MANUAL-2`, `tracking_url` null, `is_sandbox` 1. Status `shipped` at 14:28:57 UTC. One consume movement, delta -2 |
| Delivery | PASS | Status and shipping `delivered` at 14:29:23 UTC. Payment was still due 399000 and received 0 at that moment |
| Simulated collection | PASS | `TEST-COURIER-COM11`, 399000, status collected. Payment `pending → paid`. Not merchant settlement |
| Remittance | PASS | 0 remittance items for collection 36. Register and Sync were not clicked |
| Return | PASS | `RET-C1QI6ZGMTG` status `requested`, `refund_approved` 0. Refunds for the order: 0. Execute refund was not clicked. No restock |
| Guest tracking of this order | NOT TESTED | Order is customer-owned. Confirmation said the access token stays in the browser |
| Desktop | PASS | Admin order page and storefront checkout were used at the default desktop width |
| Mobile 390px | PASS | Admin order page showed Delivered, Paid, Fulfilled, stacked customer and address cards, and the hamburger. Storefront `/shop` at 390 exposed Open menu, product grid, and pagination in the accessibility tree. One screenshot frame was captured during the skeleton, so that single image is not the page’s settled state |

Register and Sync were visible and were not used. No refund was executed.
