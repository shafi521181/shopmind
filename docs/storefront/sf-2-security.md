# SF-2 security

- Cart lines can be changed only when the item belongs to the cart resolved from `X-Cart-Token` or the customer account.
- Guest carts are separated by unguessable tokens. An expired or converted token does not reopen that cart.
- `POST /cart/merge` requires a customer Sanctum session. A staff session receives 401.
- `Shopper::customer()` stops a staff cookie on `127.0.0.1` from claiming the storefront cart. Before that guard, browser checkout `ORD-20261120-KMWR1EMU` was stored on the signed-in staff user because the admin and storefront share a host-scoped session cookie. That order was not rewritten.
- Mutating requests send the Sanctum CSRF token. Prices are never accepted from the browser.
- Coupons are validated on the server at apply and again at submit.
- Stock is asserted before the session is created and again inside the submit transaction.
- Submit locks the checkout row. An existing `order_id` returns the original order.
- Confirmation is kept in this browser’s `sessionStorage`. There is no public order-by-number API on the confirmation page.
- SSLCommerz store id and bKash app key are empty. Those methods are not offered and no paid transaction was created.
- Payment status for the COD order remained `pending`.
