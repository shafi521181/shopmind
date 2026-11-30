# SF-2 browser tests

Storefront: `http://127.0.0.1:3000`. API: `http://127.0.0.1:8001`. Admin was already signed in.

| Step | Result |
| --- | --- |
| Open `/products/f1-1-qa-linen-shirt` | Published. Black / S selected. SKU `QA-LINEN-BLACK-S`. ৳1,990. In stock. |
| Add to Bag on `localhost` | CSRF token mismatch. Cookies are for `127.0.0.1`. |
| Add to Bag on `127.0.0.1` | Bag count became 1 after the API returned. |
| Cart page | Product, Black / S, SKU, ৳1,990, line ৳1,990. |
| Increase quantity | Quantity 2. Line and header subtotal ৳3,980. |
| Coupon `NOTAREAL` | “Coupon is invalid or expired.” Discount unchanged. |
| Coupon `F13WEBONLY` | Applied. Remove control shown. |
| Shipping quote for Dhaka | Standard ৳60, Express ৳120. |
| COD | Only selectable method. Card and bKash labeled unavailable. |
| Place order | Confirmation `ORD-20261120-KMWR1EMU`. Status `placed`. Payment `cod · pending`. Subtotal ৳3,980, discount ৳50, shipping ৳60, total ৳3,990. |
| Database | Same number, `payment_status=pending`, `payment_method_code=cod`, coupon `F13WEBONLY`, totals 398000 / 5000 / 6000 / 399000 minor. |
| Cart after success | Header count 0. |
| Admin `/commerce/orders` | Row `ORD-20261120-KMWR1EMU`, BDT 3,990.00. |
| 390px confirmation | Order number, address, and payment status readable. No horizontal card overflow. |
| Duplicate click | Place button disabled while the request ran. One order row. Idempotent submit is covered by `CartCheckoutOrderTest`. |

The first browser order is attached to the staff user that was already signed in on this host. See `sf-2-security.md`. The cart and checkout controllers now ignore non-customer sessions.

No console error was printed on the confirmation page. A Next.js issues badge appeared once during the first add; the add still completed.
