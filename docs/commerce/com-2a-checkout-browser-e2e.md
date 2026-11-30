# COM-2A browser checkout

Storefront `http://127.0.0.1:3022`, API `http://127.0.0.1:8022`, database `shopmind_com2a`. Headless Edge. This was the live checkout view, not the fixture checkout.

Journey at 1440x900:

1. `/products/com2a-cotton-shirt` showed heading COM2A Cotton Shirt.
2. Add to Bag was enabled and clicked.
3. `/cart` showed the shirt. Increase quantity was clicked.
4. Checkout opened.
5. Full name, mobile, email, district, and address were filled. Division stayed Dhaka.
6. Standard Delivery was selected. Cash on Delivery was visible. The card and bKash note said they are unavailable until credentials are configured.
7. Place Cash on Delivery order was enabled and clicked.
8. `/orders/confirmation` showed heading Order placed and order `ORD-20261121-FMITKEQP`. Payment text included `cod`.

The confirmation page was then checked at 320, 375, 390, 430, 768, 1024, and 1440. Horizontal overflow was 0 at each width.

Customer login from the same browser returned HTTP 200. The following navigation to `/account/orders` was aborted by the browser. A later history-only run did not finish loading `/login`. Order history and order detail were therefore verified through the customer API, not through the account page. That API returned the customer's order and hid it from the other customer with 404.
