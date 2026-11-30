# COM-2A architecture baseline

Written before any COM-2A code or database change. Classifications below are the state at the start of this checkpoint. Sqlite feature tests from CAT-2.2 are not MySQL or browser evidence.

## Located implementation

| Area | Location |
| --- | --- |
| Cart | `CartService`, `CartController`, routes under `/api/v1/cart` |
| Checkout | `CheckoutService`, `CheckoutController`, `/api/v1/checkout/sessions` |
| Orders | `Order`, `OrderItem`, `OrderService::cancel`, customer and staff order controllers |
| Inventory | `InventoryBalance`, `ReservationService::reserve`, `release`, `convertToFulfillment` |
| COD | `CodService`, `CodController` |
| Returns | `ReturnService`, `RefundService`, `ReturnController` |
| Fulfillment | `FulfillmentController` confirm, allocate, pick, pack, dispatch, deliver |
| Storefront | `LiveCheckoutView`, `LiveCartView`, `PurchasePanel`, account order list |
| Admin | `OrderDirectoryPage`, `OrderDetailPage` at `/commerce/orders` |
| Tests | `CartCheckoutOrderTest`, `Com1FulfillmentOperationsTest`, `FulfillmentFlowTest`, `CustomerAccountAccessTest`, `PaymentCodShippingReturnTest` |

POS cart routes, B2B, coupons as a program, live SSLCommerz, live bKash, and live courier booking are outside this checkpoint.

## Status model already in code

`OrderStatus`: `placed`, `paid`, `fulfilling`, `shipped`, `delivered`, `cancelled`, `returned`.

`FulfillmentStatus`: `unfulfilled`, `partial`, `fulfilled`, `cancelled`.

`ShippingStatus`: `pending`, `ready`, `shipped`, `in_transit`, `delivered`, `failed`.

There is no order status named confirmed. Confirmation is `orders.confirmed_at` and `orders.confirmed_by`.

## Invariants visible in the current services

1. `CartService::addItem` copies `variant.price_amount_minor`. The add request has no price field. Quantity must be at least 1.
2. Checkout start and submit recompute totals through `CartPricingService`. Submit locks the checkout session and the cart.
3. Submit calls `assertInventoryAvailable` and `ReservationService::reserve` inside the order transaction.
4. The reservation idempotency key is `order-{id}-variant-{variantId}`.
5. The checkout idempotency key is stored on the session and copied onto the order. A second submit returns the existing order when `order_id` is set.
6. Cancellation goes through `OrderService::cancel`. COM-1 tests release the active reservation once.
7. Full dispatch calls `convertToFulfillment` once. A second dispatch returns the existing shipment. Partial pick, pack, and ship return `partial_fulfillment_unsupported`.
8. COD becomes paid only through collection. Setting payment status to paid is `cod_collection_required`.
9. Drafts fail `Product::isPubliclyVisible`. Inactive variants fail `variant_unavailable`.
10. Staff order routes require `auth:sanctum`, `account.active`, and `staff:orders.manage`. COD reversal also requires `staff:finance.manage`.

## Baseline matrix

| Module | Class | Why |
| --- | --- | --- |
| Guest cart totals | IMPLEMENTED_AND_VERIFIED | Sqlite `test_guest_cart_add_recalculates_server_totals` passed in CAT-2.2. Browser cart not opened. |
| Authenticated cart and merge | IMPLEMENTED_AND_VERIFIED | Sqlite merge test passed. Browser merge not opened. |
| Checkout idempotency | IMPLEMENTED_NOT_VERIFIED | Sqlite repeated submit passed. Two-process same-key retry and browser double-submit were not run. |
| In-process oversell guard | IMPLEMENTED_AND_VERIFIED | Sqlite only. Two OS processes against MySQL were not run. |
| Reservation release | IMPLEMENTED_AND_VERIFIED | Sqlite cancel test passed. Not repeated on MySQL in this checkpoint yet. |
| Order ownership | IMPLEMENTED_AND_VERIFIED | Sqlite customer isolation tests passed. |
| Fulfillment through delivery | IMPLEMENTED_AND_VERIFIED | Sqlite COM-1 tests passed. Fresh browser pass not done. |
| COD collection | IMPLEMENTED_AND_VERIFIED | Sqlite. Live remittance settlement is not this checkpoint. |
| Returns | IMPLEMENTED_AND_VERIFIED | Sqlite. Restock is not automatic. |
| Shipping quote | IMPLEMENTED_AND_VERIFIED | Config methods `standard` and `express`. No live courier. |
| Online gateway | PARTIAL | Sandbox only. Not exercised here. |
| Partial line fulfillment | PARTIAL | Intentionally rejected. |
| Multi-warehouse bins | PARTIAL | Checkout uses the cart warehouse. Not expanded. |
| Coupons, B2B, POS | NOT_APPLICABLE | Present elsewhere. Not part of COM-2A. |
| Browser checkout | NOT TESTED | Required by this checkpoint. |
| Two-process MySQL race | NOT TESTED | Required by this checkpoint. |
| Public launch | BLOCKED | Still NOT READY. Live gateway and courier are out of scope. |

No commerce code was changed to produce this baseline.
