# SF-2 final report

Live cart, coupons, shipping quotes, and Cash on Delivery checkout are connected to the Laravel API on `http://127.0.0.1:8001`. Wishlist was not changed. Online gateways were not activated. Nothing was deployed or committed. The database was not reset.

## 1. API contracts reused

`GET /cart`, `POST /cart/items`, `PATCH /cart/items/{item}`, `DELETE /cart/items/{item}`, `POST /cart/coupon`, `DELETE /cart/coupon`, `POST /cart/merge`, `POST /checkout/shipping-quote`, `POST /checkout/sessions`, `GET /checkout/sessions/{token}`, `POST /checkout/sessions/{token}/submit`.

## 2. Fixture paths removed from the live journey

With `NEXT_PUBLIC_USE_CHECKOUT_FIXTURES=false`, the bag, checkout, and confirmation pages render the live views. `FIXTURE_COUPONS` is not consulted there. Design fixture views remain only when that flag is true.

## 3. Guest and authenticated carts

Guest identity is `X-Cart-Token`. Customer login calls merge, which adds quantities for the same variant. Staff sessions are not shoppers.

## 4. Variants

Add to Bag sends the selected variant id. The order item stores that id, SKU, variant name, and the variant’s current price.

## 5. Coupons

Invalid codes fail. `F13WEBONLY` discounted ৳50 on a ৳3,980 subtotal.

## 6. Shipping

Fees come from the quote endpoint. Dhaka standard was ৳60. No fee is hardcoded in the storefront.

## 7. Checkout session

The session is created from the server cart. Submit recalculates totals inside a locked transaction.

## 8. COD order

`ORD-20261120-KMWR1EMU` was created through the storefront and is stored in MySQL.

## 9. Inventory

Submit reserves stock through the existing `ReservationService`. It does not introduce a new inventory model and does not mark units sold at placement.

## 10. Payment status

`payment_status` is `pending`. The COD attempt is `initiated`. The order was not marked paid.

## 11. Duplicate orders

The place button is disabled while submitting. The API returns the existing order when the session already has an `order_id`. Feature test `coupon validation and checkout idempotent submit` passed.

## 12. Confirmation

The page shows the returned order number, date, address, variant, quantity, subtotal, discount, shipping, total, method, and pending payment. It does not invent a number.

## 13. Browser acceptance

Passed for add, quantity, invalid coupon, valid coupon, Dhaka shipping, COD, persisted order, unpaid status, empty cart, admin visibility, and 390px. Recorded in `sf-2-browser-tests.md`.

## 14. Automated tests

`php artisan test --filter=CartCheckoutOrderTest`: 7 passed, 46 assertions, about 2.4s on the rerun. Storefront Vitest was not re-run; the live path is API-backed and the fixture cart tests still describe the fixture adapter.

## 15. Performance

The provider fetches the cart on load and after a mutation or login merge. It does not poll. P1 and P1.1 (Apache on port 8001, `Env::disablePutenv()`, slim catalog queries) were not changed. No new latency sample was taken.

## 16. SF-3 blockers

- Customer account pages, order history for a guest, and tracking are not in this checkpoint. Confirmation is session-local.
- Shop listing cards still open the product instead of adding a variant. Homepage fixture cards are unchanged.
- The first browser order is owned by the staff session that was already present. Later checkouts ignore staff sessions, but guest order history still needs a customer account or a guarded guest lookup.
- SSLCommerz and bKash have no credentials.
- Product image URLs still point at port 8000.
