# SF-2 coupons

`FIXTURE_COUPONS` is not on the live bag or checkout path. The bag posts the typed code to `POST /api/v1/cart/coupon`.

The backend rejects an unknown, inactive, or expired code, a cart under the minimum, and an unsupported discount type. The storefront shows that error and does not apply a discount.

A valid code is stored on the cart. `CartPricingService` recalculates the discount from the coupon and promotion engine. The bag displays `discount_amount_minor` from that response.

Checkout submit quotes the promotion again. The order stores the coupon code and the server discount.

Configured development coupons at audit time: `F13WEBONLY` (fixed ৳50) and `F13POS10` (10 percent). Both were active with no date window. Browser acceptance applied `F13WEBONLY` and rejected `NOTAREAL`.
