# COM-2A order lifecycle

`ORD-20261121-LJ0WUAM8` was placed by the isolated customer.

| Step | HTTP | Observed state |
| --- | --- | --- |
| Customer confirm | 403 | Unchanged |
| Anonymous confirm without an origin | 401 | Unchanged |
| Staff confirm | 200 | Order status stayed `placed`. Confirmation is a timestamp |
| Confirm again | 200 | No second status |
| Allocate, pick, pack | 200 / 201 | Full quantity only |
| Partial pick of 0 | 422 | `partial_fulfillment_unsupported` |
| Dispatch | 200 | Shipping advanced. Tracking number `COM2A-MANUAL-1`. `tracking_url` is null |
| Deliver | 200 | Order status `delivered`. Payment stayed `pending` |
| Cancel after delivery | 422 | `cancellation_ineligible` |

Customer order detail for that number then reported `delivered`.

No new status was added. `paid` was reached only later, through COD collection, not through delivery.
