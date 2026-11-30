# SF-2 cart audit

The storefront bag, coupon field, and checkout were design fixtures. Laravel already owned the commerce contract.

## Reused routes

| Action | Route |
| --- | --- |
| Read cart | `GET /api/v1/cart` |
| Add variant | `POST /api/v1/cart/items` |
| Change quantity | `PATCH /api/v1/cart/items/{item}` |
| Remove | `DELETE /api/v1/cart/items/{item}` |
| Apply / clear coupon | `POST` / `DELETE /api/v1/cart/coupon` |
| Merge after customer login | `POST /api/v1/cart/merge` |
| Shipping methods | `POST /api/v1/checkout/shipping-quote` |
| Start checkout | `POST /api/v1/checkout/sessions` |
| Read session | `GET /api/v1/checkout/sessions/{token}` |
| Place order | `POST /api/v1/checkout/sessions/{token}/submit` |

There is no `POST /api/v1/cart`. Items are the mutation.

## What the API already did

- Guest cart token via `X-Cart-Token`, 72-hour open cart.
- Customer cart merge by variant id, with quantity added together.
- Server prices from the variant. Client totals are ignored.
- Coupon checks in `CouponValidationService` and again in `PromotionEngine` at submit.
- Shipping fees from `config/shopmind.php` commerce shipping methods. Dhaka uses the Dhaka amount. Express is Dhaka-only.
- Checkout rechecks stock, locks the session, and returns the existing order on a second submit.
- COD creates a payment attempt in `initiated` and leaves `payment_status` as `pending`.
- Inventory is reserved for the order. On-hand quantity is not decremented at placement.

## Gaps closed in this checkpoint

- Cart JSON now includes product name, slug, image, and alt text.
- Storefront mutations use the live routes when `NEXT_PUBLIC_USE_CHECKOUT_FIXTURES=false`.
- A staff Sanctum session no longer becomes the shopper. `Shopper::customer()` is required before a cart or checkout is bound to a user.

## Still fixture or out of scope

- Wishlist.
- Homepage and AI add-to-bag buttons that only know fixture product ids.
- Shop listing cards that link to the product instead of adding a variant.
- Online payment activation.
