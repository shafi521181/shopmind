# COM-2A failure and recovery

| Failure | What remained true |
| --- | --- |
| Second submit after a committed order | Same order number, no second reservation |
| Two processes, one idempotency key | One order number |
| Two processes, one unit of stock | One order, one reservation, one movement. The other response was 422 |
| Checkout quantity above availability | 422, no order for that attempt |
| Repeat cancel | 422, reserved unchanged |
| Repeat dispatch | 200, on_hand unchanged |
| Return request | No new inventory movement and no COD capture |
| Duplicate COD collection | 422 |

A database lock-wait timeout was not forced. A dropped HTTP response after commit was represented by the second submit, which returned the existing order. No worker retry was required for checkout. No distributed transaction is claimed.
