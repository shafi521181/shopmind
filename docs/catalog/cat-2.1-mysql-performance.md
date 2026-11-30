# CAT-2.1 MySQL performance

These timings are from one PHPUnit process using database `shopmind_cat21` and MySQL 8.4.3. They are not shared-database results and they are not a production capacity claim.

## Conditions

- Machine: 13th Gen Intel Core i5-13420H, 16 GB installed RAM, Windows
- PHP: 8.3.30
- Queue for the import execution: database driver, then in-process `queue:work --stop-when-empty --max-jobs=8000`
- Warmup: none
- Repetitions: 50 rows, 3 runs; 200, 500, and 1000 rows, 1 run each
- Dataset: one product per index. Even indexes add a second variant at price 110.00 with SKU suffix `B`
- Failure rate on the completed scale test: 0
- Peak memory is `memory_get_peak_usage(true)`
- Query count was recorded only for the 50-row first run
- p95 is not reported. Only the 50-row execution has three samples, which is enough for a middle value and not enough for a percentile tail

The same process hit MySQL error 1213 while `RefreshDatabase` dropped tables, and the other seven tests in that process errored. The scale method still completed. Those seven errors were rerun in a clean process and passed; they are not product failures. See the functional report.

## Measurements

| Rows | Run | Preview ms | Execute ms | Export ms | Queries | Peak bytes |
| --- | --- | --- | --- | --- | --- | --- |
| 50 | 1 | 310.03 | 14035.22 | 66.07 | 80 | 14680064 |
| 50 | 2 | 197.63 | 12941.03 | 82.35 |  | 16777216 |
| 50 | 3 | 169.01 | 13013.02 | 111.46 |  | 16777216 |
| 200 | 1 | 707.65 | 52370.01 | 188.68 |  | 20971520 |
| 500 | 1 | 1209.68 | 194103.57 | 516.55 |  | 31457280 |
| 1000 | 1 | 3710.00 | 804815.88 | 937.89 |  | 52428800 |

The middle of the three sorted 50-row execution times is 13013.02 ms.

The 1000-row execution took about 805 seconds in this process. Parsing and export stayed under 4 seconds. Almost all of the time is the queued import execution.

## Result

PASS for recording 50, 200, 500, and 1000 row runs on isolated MySQL, with the limits above. Do not treat the single 1000-row sample as a capacity target.
