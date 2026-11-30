# SF-2 shipping

Checkout posts `{ division, district }` to `POST /api/v1/checkout/shipping-quote`.

The response is the configured method list with server fees. For Dhaka the quote returned Standard Delivery ৳60 and Express Delivery ৳120, matching `dhaka_amount_minor` of 6000 and 12000. Express is limited to Dhaka.

The division list in the form is the COD eligible set in `config/shopmind.php`: Dhaka, Chattogram, Rajshahi, Khulna, Sylhet, Barishal, Rangpur, Mymensingh. District, area, address line, postal code, and instructions are free text. The API requires name, phone, line 1, district, and division.

If the quote returns no methods, checkout shows a configuration error and the place-order button stays disabled. The client does not submit a made-up fee. The order shipping amount is the fee stored by `CheckoutService` from the quote.
