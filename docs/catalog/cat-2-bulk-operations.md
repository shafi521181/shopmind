# CAT-2 bulk operations

The existing status job is unchanged: `POST /api/v1/staff/catalog/products/bulk` still goes through `BulkProductUpdateService`.

The bulk screen can also send `category_id` and `brand_id` on that same payload when the operator fills those inputs. The confirmation text names the status and any category or brand id, and it states that price and stock are not changed. There is no price input and no stock input on this form.

There is no bulk delete.

Selected products are passed to catalog export as `ids`. Export of a selection therefore uses the transfer endpoint, not the status job.

The category and brand inputs reuse the existing bulk allow-list. This checkpoint did not add a separate feature test for those two inputs.
