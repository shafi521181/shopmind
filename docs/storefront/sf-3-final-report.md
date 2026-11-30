# SF-3 final report

Live customer account, order history, tracking, guest verification, and returns. Stopped after SF-3. COM-1 was not started.

## 1. APIs reused

`GET /auth/user`, `POST /auth/login`, `GET /customer/orders`, `GET /customer/orders/{orderNumber}`, `POST /returns`, `GET /returns/{id}`, staff order show, and the existing return eligibility rules.

## 2. New endpoints

- `POST /api/v1/orders/track` — guest token or phone, 8/minute per IP.
- `GET /api/v1/customer/orders/summary` — total, pending, delivered.
- `GET /api/v1/customer/returns` — the signed-in customer's returns and refund rows.

`orders.guest_access_token_hash` and `guest_access_token_expires_at` were added. The plaintext token is returned once on guest checkout.

Staff order show now includes `returns` so the existing admin screen can list them.

## 3. Dashboard

Real name, email, summary counts, three recent orders, and links to history, tracking, returns, addresses, and profile. Fixture order copy is not used while checkout fixtures are off.

## 4. Order history

Server pagination, preview thumbnail when media exists, payment and fulfillment badges, view details, and track. No other customer's orders. The list does not load full order detail.

## 5. Order details

Owned-order payload only: items, variant, SKU, prices, discount, shipping, total, payment method and status, fulfillment, address, and recorded tracking.

## 6. Live tracking

Current verified status plus recorded history. No invented packed/shipped/delivered steps. Carrier links only for http(s) tracking URLs.

## 7. Guest tracking security

Order number alone is not authorization. Customer and staff orders are refused. Failures share one 404 message. Address, phone, and email are omitted. Token hash only, 90-day expiry, phone recovery, rate limit.

## 8. Returns

Eligible fulfilled orders can submit quantity, reason, and note. Duplicate quantity beyond the shipped remainder is 422 `invalid_return_qty`. Unfulfilled SF-2 COD orders stay ineligible.

## 9. Refund visibility

Status is shown only from a refund row. `RET-CYW2Y4Z48Z` has no refund row and the page says so. Pending is not displayed as completed.

## 10. Ownership tests

`CustomerAccountAccessTest`: owner list and detail, cross-customer 404, guest order hidden from a customer, staff 403 `customer_required`, logged-out 401, guest token and phone, customer-order phone rejected, invalid credentials, rate limit 429, return eligibility, duplicate quantity, refund status `pending`.

6 passed, 65 assertions. Regression: `CartCheckoutOrderTest` 9 passed, `PaymentCodShippingReturnTest` 7 passed.

## 11. Browser acceptance

Recorded in `sf-3-browser-tests.md`. Real SF-2 and SF-2.1 orders were not reassigned. Isolated order `ORD-20261120-SF3RET1` was added for the eligible return and remains COD pending.

## 12. Automated tests

Storefront `tracking-status.test.ts`: 3 passed. `tsc --noEmit`: 0 errors.

## 13. Performance

API remains `http://127.0.0.1:8001`. History is a summary resource with a page size of 10. Detail is fetched on the detail page only. No polling. `Env::disablePutenv()` is unchanged. The account session object is memoized so the order list does not refetch on every render.

## 14. Remaining blockers for COM-1

COM-1 is still staff fulfillment of a placed COD order: allocate, pick, pack, dispatch, deliver, and COD collection, with stock movement matching the shipment. SF-3 can request a return only after fulfillment is already `fulfilled` or `partial`. Refund execution still waits for a real capture. WhatsApp, Messenger, and Instagram stay blocked on `UnavailableLiveChannelProvider`. SSLCommerz and bKash were not activated.
