# CAT-2.1 final report

CAT-2 was not rebuilt. COM-2 was not started. Nothing was deployed or committed. `backend/.env` and port 8001 were not changed. Shared MySQL was not migrated, reseeded, or given an import. The Pistachio saree was not modified.

Isolated database: `shopmind_cat21`. Shared database: `shopmind ai`. The provision check printed `same=no`.

## Acceptance matrix

| # | Item | Result |
| --- | --- | --- |
| 1 | Isolated environment safety | PASS |
| 2 | Multi-variant import | PASS |
| 3 | Duplicate combination rejection | PASS |
| 4 | Idempotency | PASS |
| 5 | Bulk category update | PASS |
| 6 | Bulk brand update | PASS |
| 7 | Database queue execution | PASS |
| 8 | Worker interruption and recovery | PARTIAL |
| 9 | Browser file upload | PASS |
| 10 | Browser preview | PASS |
| 11 | Browser execution | PASS |
| 12 | Import history | PASS |
| 13 | Draft publication | PASS |
| 14 | Storefront published fixture | PARTIAL |
| 15 | Search indexing | PASS |
| 16 | Media reference handling | PASS |
| 17 | MySQL 50-row benchmark | PASS |
| 18 | MySQL 200-row benchmark | PASS |
| 19 | MySQL 500-row benchmark | PASS |
| 20 | MySQL 1000-row benchmark | PASS |
| 21 | Security | PARTIAL |
| 22 | Laravel regression | PASS |
| 23 | Storefront regression | PASS |
| 24 | Admin regression | PASS |
| 25 | Remaining limitations | PARTIAL |
| 26 | CAT-2.1 recommendation | Accept with the partials below |
| 27 | COM-2 readiness | NOT READY |
| 28 | Public launch readiness | NOT READY |

## What changed

- Bulk category and brand ids are rejected with 422 when the row does not exist.
- Bulk job reads return 403 unless the caller owns the job or is an admin.
- Media ids must be digits, unique, and already attached to the product being updated. Remote URLs stay rejected. The importer still does not write media.
- `Cat21AcceptanceTest` and `phpunit.cat21.xml` hold the isolated checks. The normal suite still uses sqlite.

## Evidence that is easy to misread

- The database queue proof is the MySQL group run: `CAT21_WORKER exit=0 connection=database database=shopmind_cat21`. The sqlite worker line is not that proof.
- The 50/200/500/1000 timings come from the scale test on `shopmind_cat21`. The other tests in that same process errored on a `migrate:fresh` deadlock and were rerun cleanly: 7 tests, 116 assertions, exit 0.
- Browser execution used a real isolated session and a real `queue:work` exit 0. The login form itself stopped on 419 in headless Edge.
- Storefront `live` mode returned 500 because this database has no CMS navigation. The recorded pages used hybrid chrome with `NEXT_PUBLIC_USE_CATALOG_FIXTURES=false` and the isolated API. Search, shop, and the product URL returned 200 and showed the shirt.
- The first full Laravel run is discarded. The clean run is 285 passed, 1 skipped, 3194 assertions, exit 0.

## Recommendation

Accept CAT-2.1 with the partials in this report. The deferred import, queue, browser, and isolated MySQL checks now have evidence. Do not start COM-2 from this checkpoint. Public launch remains NOT READY.

## Remaining limitations

- Headless login form returned 419. The API login itself returned 200.
- The product page did not render the brand and category names. The public API payload includes both.
- Both variants were visible. The second could not be selected because availability is `out_of_stock`. Import does not write inventory.
- Recovery used a second worker and the saved applied-group list. An operating-system worker was not killed mid-job.
- Media import validates existing ids only.
- Import does not publish, write stock, or download remote images.
- No date-range export and no scheduled temporary-file sweep.
- Oversized upload and a separately malformed XLSX were not new cases in this checkpoint.
- The 200, 500, and 1000 row timings are one sample each. p95 is not reported.
- AI Concierge was not given a new chat turn against this fixture. Suggestions for `CAT21` returned only the isolated product, brand, and category.
- COM-1.1 blockers were not changed.
