# CAT-2.2 import performance profile

Database: `shopmind_cat22` only. Queue driver: `database`. One sample per size. No p50 or p95.

The before run used the code already loaded by that PHP process. The after run used a freshly migrated `shopmind_cat22` and the optimized code. Query logging ran only for the 50-row execute, including the worker drain. Execute time includes `queue:work --stop-when-empty`. Parse, preview, and export are separate.

Each file creates one product per row. Even rows add a second variant. The product and variant counts below are the catalog totals after that size, because each size was imported into the same database as the previous size.

## Before

| Rows | Parse ms | Preview ms | Execute ms | Export ms | Queries | Peak bytes | Failed | Products | Variants |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 50 | 5.53 | 183.24 | 18974.54 | 70.96 | 3942 | 14680064 | 0 | 50 | 75 |
| 200 | 23.04 | 596.14 | 80094.31 | 135.17 | n/a | 20971520 | 0 | 250 | 375 |
| 500 | 59.29 | 1332.16 | 294319.42 | 398.79 | n/a | 33554432 | 0 | 750 | 1125 |
| 1000 | 53.09 | 2915.89 | 757366.92 | 1157.34 | n/a | 56623104 | 0 | 1750 | 2625 |

Every job status was `completed`. Worker exit was 0.

## Confirmed bottlenecks

`CatalogTransferService::process` rewrote the whole payload, including every group, after each product. On 50 rows that path, plus the worker, logged 3942 queries.

`CatalogSearchObserver` indexed inline and also queued `IndexProductSearchDocument` after every product and variant save. Drafts are not publicly visible, so the queued job only deleted a document that was not there. The worker then ran that job again inside the measured execute time.

Parsing stayed under 70 ms. It is not the bottleneck. Preview and export stayed under 4 seconds even at 1000 rows.

## What was not changed

The product writer, SKU uniqueness, per-group transactions, publication rules, and the rule that import does not write inventory were left in place. Redis was not added. The database engine was not changed. No direct bulk SQL writer was added.

The remaining cost is inside `ProductCatalogService::create`: nested transactions, slug existence checks, relation reloads, price sync, audit, and the inline search removal for drafts. Those calls were not bypassed.

CAT-2.1 historical execute times, measured on `shopmind_cat21`, were 13013.02 ms median for 50 rows, 52370.01 ms for 200, 194103.57 ms for 500, and 804815.88 ms for 1000. This before run is a new measurement. It is the same order of magnitude at 1000 rows and is slower at 200 and 500. It is not a reproduction of those exact figures.
