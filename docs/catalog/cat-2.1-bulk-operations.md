# CAT-2.1 bulk category and brand operations

The existing `BulkProductUpdateService` already allowed `category_id` and `brand_id`. It did not check that those ids existed. CAT-2.1 adds that check before the job is queued. An unknown category returns 422 with "Choose an existing category." An unknown brand returns 422 with "Choose an existing brand."

`AdminProductController::bulkShow` now returns 403 `forbidden_job` unless the caller created the job or the staff role is admin. Import jobs already had the same owner check.

No second bulk subsystem was added. Price, SKU, and stock remain outside the allow-list.

## MySQL evidence

The functional group on `shopmind_cat21` passed `test_bulk_category_and_brand_updates_leave_price_stock_and_status`. That test recorded:

- a support account received 403
- category id 999999 and brand id 999999 each returned 422, and the product ids stayed unchanged
- a valid category and brand move completed
- product status, variant price 99000, and SKU `CAT21-BULK-1` stayed the same
- inventory count stayed 0
- at least one `catalog.product.bulk_updated` audit row was written
- another manager received 403 for the job
- an admin received 200
- after a separate publication, a category change to "CAT21 Indexed" refreshed `searchable_text` to include `cat21 indexed`
- a two-row job whose second product was deleted finished the first row (`summary` "Kept"), recorded `failed` 1, and did not change the first price

## Result

PASS for category assignment, brand assignment, invalid ids, unauthorized access, cross-user job reads, partial failure, audit, and search refresh.
