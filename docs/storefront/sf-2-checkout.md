# SF-2 checkout

Checkout starts a session with the live cart token, the address, `shipping_method_code`, `payment_method_code=cod`, and a client idempotency key.

The API checks the cart is open and not empty, the address, the shipping method, COD eligibility, warehouse availability, and stock. It stores server totals on the session.

Submit locks the session and the cart, recalculates totals, reserves stock, writes order items with the variant id and the current variant price, records a COD payment attempt as `initiated`, marks the cart converted, and returns the order.

A second submit of the same session returns the same order. The button is disabled while the request is running.

The confirmation page reads the order payload saved in `sessionStorage` for this browser. It does not call a public order lookup, so another customer cannot load it by guessing a number. Refreshing after the tab session ends shows “No order to show” instead of a fabricated number.

COD payment status on the placed order is `pending`. Card and bKash are shown as unavailable and cannot be selected.
