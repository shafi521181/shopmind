# CAT-1 performance

## Isolated sqlite

One public list inside `Cat1IsolatedAcceptanceTest` finished in under 2000 ms and used fewer than 25 queries. That is a ceiling, not a p50/p95 series. It is not a populated-catalog benchmark.

## Shared MySQL, one published product, 10 list requests

| Metric | Value |
| --- | --- |
| n | 10 |
| HTTP errors | 0 |
| p50 | 465 ms |
| p95 | 2310 ms |

The p95 sample includes local Apache and PHP startup variance. It is not a before/after improvement. Detail and chat timings from the same run: product chat under ৳5,000 was 517 ms, shirt no-match 521 ms, cart add 197 ms. No HTTP 429.

Do not read these numbers as a large-catalog result.
