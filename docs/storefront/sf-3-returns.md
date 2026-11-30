# SF-3 returns and refunds

Customer list: `GET /api/v1/customer/returns` (`auth:sanctum`, `account.active`, `customer`).

Submit: existing `POST /api/v1/returns` with `order_number`, `reason_code`, `customer_note`, and `items[].order_item_id` plus `quantity`.

Eligibility is unchanged except duplicate protection:

- Fulfillment must be `fulfilled` or `partial`.
- `placed_at` must be inside `RETURN_WINDOW_DAYS` (default 7).
- Quantity must be at least 1 and no greater than `quantity_shipped - quantity_cancelled - open return quantity`.
- Open returns exclude status `rejected` and `cancelled`.

The account page hides the form unless fulfillment is `fulfilled` or `partial`, and still shows the API error if the server rejects the request. Unfulfilled COD orders from SF-2 stay ineligible. Their shipped quantity was not edited.

Refund text comes from `refunds.status` on the return (`pending`, `posted`, or `failed`). A return with no refund row says “No refund record”. A pending refund is not shown as completed.

Isolated order `ORD-20261120-SF3RET1` was inserted for the browser return. It belongs to `customer@shopmind.local`, payment status `pending`, method `cod`, fulfillment `fulfilled`. It does not replace `ORD-20261120-BGJG0R5A` or `ORD-20261120-KMWR1EMU`.

Staff order detail now eager-loads `returns` so the existing admin order screen can list `#id (status)`. Refund execution remains the staff route and was not called.
