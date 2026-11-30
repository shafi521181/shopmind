# SF-2.1 final report

Staff and customer identities stay on one Sanctum session. A staff session can no longer become the owner of a storefront cart or COD order.

## 1. Root cause and impact

`shopmind-ai-session` is host-only on `127.0.0.1`, so the admin login was sent with storefront API calls. Cart resolve stored that staff user on the order. The impact was wrong ownership and a path for a staff browser to place a customer-looking order. It did not grant the staff user customer RBAC, and it did not mark the order paid.

## 2. Changes

- `Shopper::customer()` is the only user passed into cart resolve, merge, checkout start, and checkout submit.
- Checkout show and submit: a guest may use the checkout token; a customer must own the session or present its cart token; a staff session alone is rejected.
- `OrderService::findOwned()` returns 404 unless the caller is the customer who owns the order.
- `PaymentController::initiate` allows the owning customer or a staff user. Another customer receives 404.
- Tests in `CartCheckoutOrderTest` cover the staff guest order, cross-customer hiding, and portal 403s.

## 3. Cookie and guard strategy

One `web` guard and one session cookie. Login regenerates the session and replaces the previous identity. Distinct cookies were rejected because they would allow both identities at once and split CSRF. CSRF and staff permission checks are unchanged.

## 4. Isolation

Staff portal login cannot use a customer account, and the reverse is `wrong_portal`. Customer routes reject staff. Staff routes reject customers. Guest carts stay on `X-Cart-Token`. Merge runs only for a customer and only with the presented token.

## 5. Ownership

| Order | Owner | Payment |
| --- | --- | --- |
| `ORD-20261120-U1TJ7OKD` | Guest (`user_id` null), placed while the staff jar was signed in | `pending` / `cod` |
| `ORD-20261120-BGJG0R5A` | `customer@shopmind.local` | `pending` / `cod` |
| `ORD-20261120-KMWR1EMU` | Still the staff user from SF-2, left unchanged | `pending` / `cod` |

## 6. Browser acceptance

Recorded in `sf-2-1-browser-tests.md`. Contexts were separate cookie jars on `127.0.0.1`, which is the boundary the browser uses. A single browser profile cannot be staff and customer at the same time.

## 7. Tests

`php artisan test --filter=CartCheckoutOrderTest`: 9 passed, 64 assertions. The seven existing cart, coupon, stock, idempotent submit, and reservation tests still passed.

## 8. SF-3

Guest confirmation is still this browser’s `sessionStorage`. `/orders/track` is still a fixture and must not grow a public lookup by order number. A guest order with only a phone has `guest_email` null; the phone is in the address snapshot. Account order history for that guest needs an explicit customer login or a guarded recovery flow, which is SF-3.
