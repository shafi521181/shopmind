# AI-2B performance

Measured inside the 80-product isolated evaluation, 60 queries, SQLite.

| Metric | Value |
| --- | --- |
| Dataset | 80 products |
| p50 | 12.18 ms on the quiet suite run |
| p95 | 26.10 ms on that run; an earlier loaded run reached 108.95 ms |
| SQL queries in the heaviest sample | 19 |
| Errors | 0 |
| Candidate cap | 50 |
| Result cap | 10 in the evaluation, 8 on the public AI response |

The p95 spread is timer noise on a small set. It is not a production latency budget. Fuzzy comparison is only against the small canonical list, not against every document. Semantic retrieval added no time because it returns immediately.

Shared MySQL was not used as a benchmark. It still has one published product.
