# AI-2A performance

## Isolated SQLite set

`Ai2aSearchIndexTest` built 40 published products and ran 11 searches for `bench cotton`.

| Metric | Measured |
| --- | --- |
| Dataset | 40 products |
| p50 | 18.13 ms |
| p95 | 21.58 ms |
| Queries in the last sample | 9 |
| Errors | 0 |

`EXPLAIN QUERY PLAN` for the SQLite document lookup returned a plan and did not error. This is a small isolated set, not a production ranking benchmark. Earlier samples in the same test were p50 7.22 / p95 13.86 and p50 21.26 / p95 26.20. The spread is timer noise on a tiny set.

## Shared MySQL

`EXPLAIN SELECT product_id FROM product_search_documents WHERE searchable_text LIKE '%saree%'` returned `type=ALL`, no key, 1 row. One indexed product cannot support a scalability claim. The rebuild of that one product took 150 ms and did not change the product row.

No N+1 was added to the public catalog list. Document lookup is one query, then the existing published list hydrates the bounded IDs with its current eager loads.
