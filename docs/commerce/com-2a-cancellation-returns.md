# COM-2A cancellation and returns

Cancellation is allowed only while the order is `placed`, payment is `pending` or `failed`, and fulfillment is `unfulfilled`.

| Check | Result |
| --- | --- |
| Customer cancel of a new placed order | 200. Reserved fell by 1 |
| Repeat cancel | 422 `cancellation_ineligible`. Reserved did not change |
| Cancel after delivery and collection | 422 `cancellation_ineligible` |
| Return before delivery | 422 |
| Return after delivery, quantity 1 | 201 |
| Payment after that return request | stayed `pending` |
| Inventory movements after the return request | unchanged |

The return request did not restock and did not collect COD. No new return state machine was added. A return approval, rejection, and refund execution were not walked beyond the existing request creation.
