# SF-3 guest tracking security

`POST /api/v1/orders/track` is public and throttled to 8 requests per minute per IP (`order-track`).

The body requires an order number plus either `access_token` or `phone`. An order number alone is rejected with 404 and the message “Order could not be verified.” The same message is used for an unknown order, a wrong phone, a wrong token, an expired token, and a customer-owned order. The response does not say which check failed.

Authorization:

- Customer-owned and staff-owned orders are never returned by this endpoint. The customer signs in and uses `/customer/orders/{orderNumber}`.
- Guest orders (`user_id` null) match a phone number of at least 8 digits against the shipping snapshot phone, compared with `hash_equals` after stripping non-digits.
- New guest checkouts also receive a 48-character token once, on the checkout response only. The database stores `sha256` in `guest_access_token_hash`. The plaintext is not a column, is not written to the application log by this flow, and is not put in the tracking URL.
- The token expires after `shopmind.commerce.guest_tracking.token_ttl_days` (default 90). After expiry, the phone check is the recovery path. There is no email reset for a guest token.

The verified payload includes status, totals, item name, SKU, quantity, recorded timeline, and shipment tracking fields. It omits the street address, phone, email, and customer name.

The storefront confirmation keeps the token in `sessionStorage` under `shopmind.last_order` and does not print it. Tracking sends it only when the typed order number matches that stored order.

Existing guest order `ORD-20261120-U1TJ7OKD` has no token because it was placed before this column. Phone verification is its recovery path.
