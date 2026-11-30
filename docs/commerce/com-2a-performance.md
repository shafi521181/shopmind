# COM-2A performance sanity

One sample each, against `shopmind_com2a` through the isolated API. This is not a load test and not a capacity claim.

| Operation | Latency |
| --- | ---: |
| Cart read | 98 ms |
| Add to cart | 114 ms |
| Checkout submit | 131 ms |
| Cancel | 108 ms |
| Customer order detail | 113 ms |

In-process query counts on the same database, not the HTTP process:

| Operation | Queries | Peak bytes |
| --- | ---: | ---: |
| Recalculate one open cart | 2 | 6291456 |
| Load one order with items and status history | 3 | 6291456 |

Lock waits were not measured. Error rate on these timed calls was 0. No concurrent load was applied.
