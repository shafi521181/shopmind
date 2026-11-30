# COM-2A business invariants

These are the rules the current code already enforces. COM-2A did not add a new order-state model.

| # | Invariant | Result on shopmind_com2a |
| --- | --- | --- |
| 1 | Server price is authoritative | Add with `unit_price_amount_minor: 1` stored 150000. |
| 2 | Client totals cannot override checkout | Checkout body sent `total_amount_minor: 1`. Session total was 156000 (150000 plus 6000 Dhaka standard shipping). |
| 3 | Checkout does not oversell | Two processes, stock 1. One order, one 422 `insufficient_stock`. |
| 4 | Reserved cannot exceed availability | Race variant ended on_hand 1, reserved 1. Shirt ended on_hand 18, reserved 5. |
| 5 | Order items snapshot the checkout price | Submitted item `unit_price_amount_minor` was 150000. A later cart reprice did not change that order. |
| 6 | One idempotency key, one order | Repeated submit and two processes with `com2a-same-key` returned `ORD-20261121-Y8G5VPGD`. |
| 7 | Cancel releases once | Reserved fell 3 to 2. A second cancel stayed 2 and returned 422 `cancellation_ineligible`. |
| 8 | Fulfillment cannot exceed the order | Partial pick returned 422 `partial_fulfillment_unsupported`. |
| 9 | Collection cannot exceed the amount due | Due was 156000. Due plus 1 returned 422 `invalid_amount`. |
| 10 | Another customer cannot read the order | Cross-customer GET returned 404. Anonymous GET returned 401. |
| 11 | Invalid transitions fail | COD payment override returned 422 `cod_collection_required`. Delivered cancel returned 422 `cancellation_ineligible`. |
| 12 | Failed checkout does not reserve | Quantity 25 returned 422 `insufficient_stock` before an order existed. |
| 13 | Retry does not duplicate movements | Second dispatch left on_hand at 19. Return request left movement count unchanged. |
| 14 | Drafts cannot be purchased | 422 `product_unavailable`. |
| 15 | Inactive variants cannot be purchased | 422 `variant_unavailable`. |

Order statuses remain `placed`, `paid`, `fulfilling`, `shipped`, `delivered`, `cancelled`, and `returned`. Confirmation is a timestamp. There is no `confirmed` status.
