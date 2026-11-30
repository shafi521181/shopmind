# SF-2 cart integration

`NEXT_PUBLIC_USE_CHECKOUT_FIXTURES=false`.

`LiveCartProvider` loads `GET /cart` once, then replaces state from each mutation. The header count updates only after the API returns. Quantity buttons stay disabled while a mutation is in flight.

Add to Bag on the product page, related products, and `ProductGrid` sends `product_variant_id` and quantity. The browser does not send a price.

The bag page shows the API image, product name, variant name, SKU, unit price, quantity, line total, warnings, subtotal, and discount. Shipping is not invented on the bag. The copy says it is calculated at checkout.

The cart token stays in `localStorage` under `shopmind.cart_token`. The API client sends it as `X-Cart-Token`.

Customer sign-in calls `POST /auth/login` with `portal=customer`, then `POST /cart/merge`, then refreshes the bag. A failed merge does not pretend the local fixture cart is the order cart.

Open the storefront at `http://127.0.0.1:3000`. `localhost` cannot read the Sanctum cookie set by `127.0.0.1:8001`, and the API then returns `CSRF token mismatch`.

After a successful submit the cart is `converted`. The next `GET /cart` creates a new empty cart.
