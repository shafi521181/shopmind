# COM-2A checkout idempotency

The existing checkout key was reused. No second idempotency store was added.

| Case | Evidence |
| --- | --- |
| Same key, second submit | `com2a-idem-2` created `ORD-20261121-LJ0WUAM8` with 201. The repeat returned 200 and the same number. |
| Same key, two processes | PIDs 27344 and 32888. Submit times 1795282794.546233 and 1795282794.549345. Both returned `ORD-20261121-Y8G5VPGD`, one 201 and one 200. No stack trace. |
| Different keys | `com2a-idem-2`, `com2a-same-key`, `com2a-cancel-1`, `com2a-return-1`, and the browser order are different order numbers. |
| Failed start | Quantity 25 returned 422 `insufficient_stock` and did not add an order for that attempt. |

Shirt reservations after the same-key race were 3, matching 3 shirt orders at that moment. The raced key did not add a second reservation.
