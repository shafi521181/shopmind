# COM-1.1 concurrency tests

Harness: two independent PHP processes, MySQL row locks, barrier files under `backend/storage/logs/com11-race/`. Result file: `backend/storage/logs/com11-race-result.json`. `failed: 0`. No `"pass": false` entries. Isolated SKUs and orders only. Historical orders were not rewritten.

| Scenario | Repeats | Result |
| --- | --- | --- |
| A. Same order allocated twice | 6/6 PASS | One `ok`, one `nothing_to_allocate`. `quantity_allocated` 1, one allocation row. On-hand stayed 5, reserved 1 |
| B. Two checkouts, one unit of stock | 6/6 PASS | One `ok`, one `insufficient_stock`. One order reserved. On-hand 1, reserved 1, available 0 |
| C. Duplicate dispatch | 4/4 PASS | Both HTTP-level calls returned `ok` because the second dispatch is idempotent. One dispatched tracking event, one consume movement. On-hand 3 to 2, reserved 1 to 0. Tracking number `COM11-RACE`, no tracking URL |
| D. Duplicate COD collection | 4/4 PASS | One `ok`, one `duplicate_collection`. Collected 16000 of due 16000. Payment `paid`. Courier `TEST-COURIER-COM11` is simulated, not merchant cash |
| R. Duplicate remittance | 4/4 PASS | One `ok`, one `duplicate_remittance`. Exactly one remittance item. Fee 0. Simulated courier `TEST-COURIER-COM11`. Not merchant settlement |
| E. Cancel versus allocate | 6/6 PASS | Allocate won every trial. Status `fulfilling`, allocated 1, reservation `active`, on-hand stayed 4, reserved 1. Loser code `cancellation_ineligible` |

Scenario E did not observe a cancel-first winner. That is consistent with `OrderService::isCancellable`, which rejects an order once allocation has moved it to `fulfilling`. Sequential PHPUnit still covers a cancel that releases an active reservation before allocation. The rule was not weakened.

These rows remain in MySQL. They are simulated test records.
