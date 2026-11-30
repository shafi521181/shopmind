# AI-2C.3 candidate cap

Isolated SQLite fixtures. Query `capstone` against products named `Capstone Cell {n}`. This string is not a category name, so intent parsing keeps the keyword and lexical retrieval runs.

Re-run during the search suite on 2026-11-21:

| Matching products | Reported total | Latency | SQL queries |
| --- | --- | --- | --- |
| 50 | 50 | 38.69 ms | 12 |
| 200 | 200 | 49.02 ms | 12 |
| 250 | 200 | 73.13 ms | 12 |

Test: `backend/tests/Feature/Api/V1/Search/Ai2c3CandidateCapTest.php`. Assertions require the exact totals above. 18 search tests passed, 385 assertions.

## What the numbers mean

- 50 and 200 are complete for those fixture sizes.
- 200 of 250 is the retrieval window. It is not the size of the matching catalog.
- The cap is applied inside lexical retrieval (`orderBy product_id limit 200`) before catalog price, brand, and availability filters.
- A later eligible product can be omitted.
- Pagination `meta.total` counts the filtered candidate window.
- A query that resolves to only a category or brand, such as `battery` when that category exists, drops the keyword and does not use this cap. That path is not a cap measurement.

The cap in `config/shopmind.php` (`catalog_candidate_limit` 200) was not changed.

## Status

PARTIAL for pagination completeness. PASS for characterizing the existing window.
