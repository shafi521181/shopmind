# SF-2.1 browser and session tests

Separate cookie jars were used against `http://127.0.0.1:8001`. The storefront origin header was `http://127.0.0.1:3000`. `localhost` was not used. One browser profile cannot hold two sessions, because there is one host-scoped session cookie. The jars are the separate contexts.

| Case | Result |
| --- | --- |
| A. Guest cart and checkout capability | Covered by `CartCheckoutOrderTest` guest add, coupon, and idempotent COD submit. Payment stays `pending`. |
| B. Customer only | `customer@shopmind.local` signed in with `portal=customer`. |
| C. Staff only | `admin@shopmind.local` signed in with `portal=staff`. |
| D. Both sessions on one host | Staff and customer jars were valid at the same time. Neither could read the other’s order API. |
| E. Guest checkout after staff login | Staff jar placed `ORD-20261120-U1TJ7OKD`. Database `user_id` is null. Payment `pending`, method `cod`, total 51000 minor (mug + Dhaka standard shipping). |
| F. Customer checkout while staff jar still exists | Customer jar placed `ORD-20261120-BGJG0R5A`. `user_id` 1, `customer@shopmind.local`, type `customer`. Payment `pending`, method `cod`, total 205000 minor. |
| G. Guest cart merge | A third guest jar added one item. `POST /cart/merge` with that cart token on the customer jar returned quantity 1 and no error. |
| H. Guest confirmation | Customer jar `GET` of the guest order returned `not_found`. Checkout URL without the guest cart token was not readable by the customer jar. |
| I. Customer confirmation | The customer who placed `ORD-20261120-BGJG0R5A` received that order from submit. A second submit returned the same number. |
| J. Other customer / other portal | Staff `GET /customer/orders/{customer order}` returned `customer_required`. Customer `GET /staff/cod/orders/{order}` returned `staff_required`. |
| Wrong portal | Staff login with `portal=customer` and customer login with `portal=staff` both returned `wrong_portal`. |

No order was marked paid. Cookie jar files were deleted after the checks. The earlier order `ORD-20261120-KMWR1EMU` was not rewritten; it remains the staff-owned row from before this guard.
