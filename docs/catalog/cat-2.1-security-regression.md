# CAT-2.1 security regression

Backend permissions were checked on `shopmind_cat21` and, for the browser, on the isolated API port 8011. No shared catalog row was changed.

## Covered in the CAT-2.1 functional tests

- Support account: 403 on the bulk update request
- Another manager: 403 reading a bulk job and 403 reading an import job
- Admin: 200 reading the bulk job
- Invalid category and brand ids: 422, product ids unchanged
- CSV cell `=1+1` in the summary: preview error `formula_rejected`
- Error CSV contained `formula_rejected`, did not contain `=1+1`, and did not contain `Stack trace`
- Another catalog manager can export. A support account export returned 403
- Uploaded name `../secret.csv` was accepted as a file upload and every stored path under `catalog-imports` contained no `..`
- Media id `../`, a foreign media id, and a duplicate media id were rejected
- Remote `http` and `https` media values return `remote_media_not_allowed`
- Repeating an import job did not create a second product
- A cancelled job and a failed job created no product
- The unauthenticated browser was redirected from `/commerce/catalog/bulk` to `/login`

## Covered by the existing transfer suite when the full Laravel run passes

`CatalogTransferTest` already rejects XLSX formula cells and numeric Excel SKU cells. That file is part of the normal PHPUnit suite. CAT-2.1 did not add a separate numeric-SKU assertion; the new test name mentions it, but the new method checks the CSV formula, the error report, cross-user reads, and the stored path.

## Not executed as new CAT-2.1 cases

- a file over the 2 MB cap
- a truncated or otherwise malformed XLSX besides the formula-cell case already in `CatalogTransferTest`
- a date-range export
- a scheduled temporary-file sweep

## Result

PARTIAL. The new checks passed for authorization, formula CSV, error disclosure, path-safe storage, and media reference rejection. Oversized and separately malformed workbook cases were not run in this checkpoint.
