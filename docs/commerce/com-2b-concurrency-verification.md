# COM-2B concurrency verification

## Preserved COM-2A PASS

COM-2A proved genuine two-process MySQL concurrency on `shopmind_com2a`:

| Process | PID | Submit time | HTTP | Result |
| --- | --- | --- | --- | --- |
| A | 2008 | 1795282780.549548 | 422 | `insufficient_stock` |
| B | 7012 | 1795282780.539807 | 201 | `ORD-20261121-QA1NJ4Z9` |

Timestamps 9.7 ms apart. One order, one reservation, on_hand unchanged except reserved 1, no stack trace.

COM-2B did **not** re-run that race. Isolation was verified on a new database (`shopmind_com2b`) without mutating the shared catalog. The concurrency PASS is preserved.

## COM-2B idempotency / double-submit evidence

| Check | Result |
| --- | --- |
| API submit replay same key | 200, same `order_number` (`com2b-lifecycle.php`) |
| Browser double-click Place COD | One session 201 + one submit 201; second click suppressed by client `busy` |
| No new inventory accounting system | Confirmed — existing ReservationService / CheckoutService only |
