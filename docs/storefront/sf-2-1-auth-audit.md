# SF-2.1 authentication audit

## Root cause

Admin and the storefront both call `http://127.0.0.1:8001`. Sanctum uses one `web` session guard. `SESSION_COOKIE` is unset, so the cookie name is `shopmind-ai-session`. `SESSION_DOMAIN` is null, so the cookie is host-only for `127.0.0.1` and is sent from every port on that host.

A storefront request with `credentials: "include"` therefore sent the admin session. `CartService::resolve()` treated `$request->user()` as the shopper. `ORD-20261120-KMWR1EMU` was saved with `user_id` of `admin@shopmind.local`.

That was an ownership bug, not a second guard. The staff user did not gain a customer role. The order was simply attributed to whichever session the browser already held.

## What already isolated the portals

- `LoginUserAction` rejects the wrong portal: staff cannot sign in with `portal=customer`, and a customer cannot sign in with `portal=staff` (`wrong_portal`).
- `EnsureStaff` requires `isStaff()`, an active account, and the route permission. A customer receives 403.
- `EnsureCustomer` requires `isCustomer()`. A staff user receives 403 on `/api/v1/customer/orders`.
- Customer order reads go through `OrderService::findOwned()`, which now returns 404 unless the caller is that customer.
- Payment initiation allows the owning customer or a staff user. Another customer receives 404.
- Order tracking at `/orders/track` is still the design fixture. It does not look up a live order by number.
- Confirmation stays in this browser’s `sessionStorage`. There is no public order-number API.

## Cookie decision

Separate guards or cookie names are not required. Two cookies on one host would let one browser stay signed in as staff and customer at the same time, and it would split CSRF and session rotation. The compatible fix is to keep one Sanctum session and one identity:

- Signing in regenerates the session, so a customer login replaces the staff login in that browser.
- Commerce binds a user only through `Shopper::customer()`. A staff session leaves the cart and the order as a guest.
- A staff session cannot open a checkout URL unless it also presents that checkout’s `X-Cart-Token`.
- CSRF stays enabled.

`localhost` and `127.0.0.1` are different cookie hosts. Authentication checks use `127.0.0.1` only.
