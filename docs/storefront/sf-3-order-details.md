# SF-3 order details

`GET /api/v1/customer/orders/{orderNumber}` is the only source for the account detail page.

The page shows the order number, placed time, item name, variant name, SKU, quantity, unit price, line total, subtotal, discount, shipping, grand total, payment method, payment status, fulfillment status, and the shipping address stored on that order.

Money is minor units divided by 100 for display. A COD order whose payment status is not `paid` is labeled unpaid until collection is recorded.

Payment attempts are shown only when the order payload includes them. No transaction is invented.

A customer who does not own the order receives 404 `not_found`. The page shows “Order not found.” and a retry action.
