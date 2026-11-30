# COM-2A cart acceptance

API: `http://127.0.0.1:8022`. Database: `shopmind_com2a`. Guest requests used the storefront origin and a CSRF cookie, which is what the storefront sends.

| Check | Result |
| --- | --- |
| Guest add, quantity 2 | 200, subtotal 300000 |
| Client price and total fields | Ignored. Unit price 150000 |
| Cart read | Same subtotal and quantity |
| Update quantity to 1 | 200, subtotal 150000 |
| Remove item | 200, no lines |
| Negative quantity | 422 |
| Draft `COM2A-DRAFT` | 422 `product_unavailable` |
| Inactive `COM2A-OFF` | 422 `variant_unavailable` |
| Price change after add | Cart unit price moved 150000 to 160000, then back to 150000 after restore |
| Authenticated cart | Customer login 200, then checkout used that cart |
| Cart merge | Not repeated in this MySQL run. The existing sqlite merge test was not re-run here |

Browser cart, after Add to Bag, showed COM2A Cotton Shirt. Increase quantity was clicked and the cart showed 2 before checkout.

`GET /api/v1/catalog/products?q=Pistachio` returned total 0.
