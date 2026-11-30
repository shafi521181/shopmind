# CAT-2 performance

Preview timings from `CatalogTransferTest` on SQLite, one PHPUnit process, including parsing, validation, and inserting the job row. These are not MySQL measurements and they are not a production capacity claim.

| Rows | Preview milliseconds |
| --- | ---: |
| 50 | 79.41 |
| 200 | 132.46 |
| 500 | 343.84 |
| 1,000 | 1,162.89 |

Each row was its own product group with one variant. All four previews returned `ready` and created zero products. Peak memory, query count, export duration, and an isolated MySQL run were not measured. The 2,000-row cap was not timed.
