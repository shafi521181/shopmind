# CAT-2.1 database queue

These results use the database queue driver on `shopmind_cat21`. They are not sync-driver results. The sqlite run printed `CAT21_WORKER exit=0 connection=database database=:memory:` and is not used as MySQL proof.

## Functional MySQL run

Command:

`vendor\bin\phpunit -c phpunit.cat21.xml --group cat21-functional`

Worker line from that process:

`CAT21_WORKER exit=0 connection=database database=shopmind_cat21`

The success test set `queue.default` to `database`, executed an import, and observed:

- job status `pending` before the worker
- `jobs` count 1
- product count 0
- `Artisan::call('queue:work', ['--stop-when-empty' => true, '--max-jobs' => 20])` returned 0
- `jobs` count 0 afterward
- transfer status `completed`
- history status `completed`
- a second `queue:work --once` left the SKU count at 1

Cancellation: execute, cancel, then the worker. SKU `CAT21-CANCEL` was absent.

Failure: the referenced brand was force-deleted after preview, the worker ran, status became `failed`, and SKU `CAT21-FAIL` was absent. The import exception is caught inside the transfer service, so this failed catalog job does not by itself create a `failed_jobs` row.

Resume: the payload was reduced to the first group before the worker. Only `CAT21-RESUME-A` existed. Restoring both groups and calling `process()` created `CAT21-RESUME-B` once and did not add a second `CAT21-RESUME-A`.

## Browser worker

From the isolated admin session, after the shirt import was queued:

`php artisan queue:work --stop-when-empty --max-jobs=20`

with `DB_CONNECTION=mysql`, `DB_DATABASE=shopmind_cat21`, and `QUEUE_CONNECTION=database`.

Exit code 0. The output showed `ProcessCatalogImportJob` running and the page then showed `completed`.

No worker was left running. The shared database queue was not used.

## Result

PASS for submit, queued status, worker completion, persisted status, history, replay, cancellation, failed processing, and resume without duplicating the first group.

Worker restart was covered by a later `queue:work` call, not by killing an operating-system process mid-job. The resume case is the interruption evidence: the first group was already applied and the second group was processed later without a duplicate.
