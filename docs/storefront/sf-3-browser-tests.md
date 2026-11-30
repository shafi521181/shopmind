# SF-3 browser tests

Host: `http://127.0.0.1:3000` for the storefront and `http://127.0.0.1:5174` for admin. One host-only session cookie, so the last login replaces the previous identity.

| Check | Result |
| --- | --- |
| A. Customer login | Seeded customer signed in from `/login?next=/account` and landed on the account page. |
| B. Dashboard | Name Demo Customer, email `customer@shopmind.local`. Counts from the API: total 3, pending 2, delivered 1. |
| C. Order history | `ORD-20261120-SF3RET1` pending payment / fulfilled / delivered, `ORD-20261120-BGJG0R5A` pending / unfulfilled / placed, and the existing POS order `ORD-POS-20261118-31BYOC` partially refunded / fulfilled / placed. One list request after the session object was memoized. |
| D. Order details | BGJG0R5A shows linen shirt Black / S, SKU `QA-LINEN-BLACK-S`, ৳1,990, shipping ৳60, total ৳2,050, COD, payment pending. |
| E. Tracking | Current status placed, fulfillment unfulfilled, shipping pending, plus the three recorded status-history rows. No packed or shipped step. |
| F. Guest tracking, valid | `ORD-20261120-U1TJ7OKD` with the checkout phone. Status placed, COD pending, total ৳510, item name and SKU. Street address and phone were not in the result. |
| G. Guest tracking, invalid | Order number alone asks for a phone. A wrong phone returns “Order could not be verified.” |
| H. Cross-customer | Customer opening `ORD-20261120-KMWR1EMU` sees “Order not found.” |
| I. Staff session | With the admin session, `/account` and `/account/orders` show “Customer account required” and do not list orders. |
| J. Return | `ORD-20261120-SF3RET1`, quantity 1, reason `changed_mind`. Created `RET-CYW2Y4Z48Z`, status requested. |
| K. Admin | After signing the admin account back in, `/commerce/orders/ORD-20261120-SF3RET1` shows `#1 (requested)`. Payment on that order remains Pending. |
| L. 390px | Emulated width 390. `scrollWidth` matched the viewport. Tracking and the return card stacked. |
| M. Console | The Next.js dev overlay reported one hydration warning. The stack did not name the new account components. The earlier order-list request loop was fixed before this pass; the list then issued one request. |

The browser was left signed in as the admin account because that login replaced the customer session. Sign the customer in again on `127.0.0.1:3000` before another storefront account check.
