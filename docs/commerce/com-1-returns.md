# COM-1 returns

SF-3 return rules are unchanged. Window remains `shopmind.commerce.returns.window_days` = 7 from `placed_at`.

Returnable quantity is `quantity_shipped - quantity_cancelled - open return quantities`. Open returns exclude rejected and cancelled. A newly placed order has `quantity_shipped` 0, so it is not returnable. Fulfillment must be `fulfilled` or `partial`, otherwise `return_ineligible`. Quantity above the returnable amount is `invalid_return_qty`.

COM-1 does not restock on return request. Existing staff receive, inspect, restock, and refund actions are unchanged. A pending COD payment does not create a captured refund. `RefundService::execute` is still the only path that posts a refund, and it was not called for the browser order.

## Tests

- Return request before shipment: 422.
- Return request after delivery, while COD payment is still pending: 201. Payment stays pending. No refund row is created by the request.

The browser acceptance did not submit a return for `ORD-20261120-PCUINBCS`. After dispatch that order has `quantity_shipped` 1 and status `delivered`, so the existing return API would accept an eligible request inside the 7-day window. `ORD-20261120-SF3RET1` and its requested return `RET-CYW2Y4Z48Z` were left as they were.
