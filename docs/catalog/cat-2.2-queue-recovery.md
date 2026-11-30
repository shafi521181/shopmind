# CAT-2.2 database queue recovery

Database: `shopmind_cat22`. Driver: `database`. Workers used `--stop-when-empty --timeout=1200 --tries=3` and `DB_QUEUE_RETRY_AFTER=8`. No shared worker was killed.

## Forced stop of job 6

A 40-row import finished in about 3 seconds, before a kill could land. The interrupted run used 150 new SKUs.

`taskkill` of that worker while `ProcessCatalogImportJob` was `RUNNING` left:

| Field | Value |
| --- | --- |
| status | processing |
| processed | 105 |
| products | 105 |
| variants | 105 |
| duplicate SKUs | 0 |
| queue jobs | 1 |
| failed_jobs | 0 |

After the retry interval, a new worker logged the same job `RUNNING` and `5s DONE`. The database then had status `completed`, processed 150, products 150, variants 150, duplicate SKUs 0, queue jobs 0, and failed_jobs 0.

This was a forced process termination and a later retry. It was not a graceful shutdown and not an exception thrown inside the job. `tries=3` allowed the second attempt. `payload.applied` skipped groups already committed.

## Summary counter defect

Job 6 completed with `summary.created_products` 150 and `summary.created_variants` 45. `process()` restored the product counters from the payload and reset the variant and failed counters to zero, so the second attempt wrote only its own 45 variants into the summary. The product and variant tables were not duplicated.

`process()` now starts `created_variants`, `updated_variants`, `failed`, and the error list from the saved job.

## Forced stop of job 8 after that fix

200 new SKUs, prefix `CAT22-R2-`. The worker was killed about two seconds after the job logged `RUNNING` (`taskkill` PIDs 19836, 17208, and 17248, that worker tree only).

| Field | After kill | After resume |
| --- | ---: | ---: |
| status | processing | completed |
| processed | 49 | 200 |
| summary created products | 49 | 200 |
| summary created variants | 49 | 200 |
| applied groups | 49 | 200 |
| `CAT22 Resume Two` products | n/a | 200 |
| `CAT22-R2-` variants | n/a | 200 |
| duplicate SKUs | n/a | 0 |
| failed | 0 | 0 |

The restarted worker logged `RUNNING` at 11:18:51 and `19s DONE` at 11:19:10. Phase ended `done`.

A crash between the product commit and the JSON progress update can still retry a created SKU and record `sku_taken`. That window was not hit in these two kills.
