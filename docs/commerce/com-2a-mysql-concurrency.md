# COM-2A two-process MySQL concurrency

Database `shopmind_com2a` on MySQL. Variant `COM2A-RACE` started at on_hand 1, reserved 0. Two PHP processes were started together. Each created its own cart and checkout session, wrote a ready file, and waited until the other file existed. Only then did each submit.

| Process | PID | Submit time | HTTP | Result |
| --- | --- | --- | --- | --- |
| A | 2008 | 1795282780.549548 | 422 | `insufficient_stock` |
| B | 7012 | 1795282780.539807 | 201 | `ORD-20261121-QA1NJ4Z9` |

The submit timestamps are 9.7 ms apart. Both checkout sessions already existed before either submit, so the requests were not a single-process loop and not a fully sequential checkout.

After both processes exited:

| Measure | Value |
| --- | --- |
| on_hand | 1 |
| reserved | 1 |
| orders for the variant | 1 |
| reservations | 1 |
| inventory movements | 1 |
| stack trace | no |

The loser received a normal 422. No deadlock or lock-wait error was returned. A database lock-timeout was not induced.

Same-customer and same-key races were run separately on the shirt, which had more than one unit available. That pair shared one order. Cancellation concurrent with checkout was not run.
