# SF-3 order history

`GET /api/v1/customer/orders?page=&per_page=` returns `OrderListResource`.

Each row has order number, placed date, total, payment status, fulfillment status, order status, payment method, and the first item preview (name, SKU, quantity, image when the product has media).

The list query selects header columns only. It does not load addresses, payment attempts, shipments, or status history. Page size is capped at 20. The storefront asks for 10.

`GET /api/v1/customer/orders/summary` is registered before `/{orderNumber}`. Counts are SQL counts for the signed-in customer:

- `total`: every owned order
- `pending`: status `placed`, `paid`, `fulfilling`, or `shipped`
- `delivered`: status `delivered`

The storefront dashboard uses those counts. It does not count the visible cards.

Empty, error, and retry states are on the account orders page. A staff session sees “Customer account required” and does not call the customer order API.
