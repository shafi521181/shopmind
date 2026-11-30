# CAT-2 import preview

`POST /api/v1/staff/catalog/transfers/preview` stores the upload under `catalog-imports/{uuid}.{csv|xlsx}` and writes one `catalog_bulk_jobs` row.

Preview does not call product create or update. The feature test asserts the product count is unchanged after preview and that inventory balances stay at zero.

The response includes status `ready` or `failed`, row counts, planned creates and updates, price-change count, the first 50 preview groups, and up to 500 errors. The admin table pages those preview rows 10 at a time and does not render the whole file.

Execution is a second request. The button stays disabled until the job status is `ready` and the confirmation checkbox is checked. The status text is the value returned by the API.
