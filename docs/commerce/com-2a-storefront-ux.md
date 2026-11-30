# COM-2A storefront UX

Headless Edge against `http://127.0.0.1:3022`.

The product page, cart, checkout form, shipping choice, COD choice, and confirmation page were used in one journey. Add to Bag, Increase quantity, Checkout, and Place Cash on Delivery order were enabled when used. The confirmation heading was Order placed.

Overflow on that confirmation page:

| Width | scrollWidth minus clientWidth |
| --- | ---: |
| 320 | 0 |
| 375 | 0 |
| 390 | 0 |
| 430 | 0 |
| 768 | 0 |
| 1024 | 0 |
| 1440 | 0 |

Accessible names used by the form were Full name, Mobile number, Email (optional), District, and Address line. Focus order and a forced validation error were not exercised. Cart removal was verified on the API, not by clicking Remove in the browser.

The account orders page did not finish loading in the browser. Login itself returned 200.
