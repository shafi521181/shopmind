# CAT-2 field mapping

The admin can map one file header to one known field before preview. Unknown headers are ignored. Required fields must be present after mapping.

Matching for brand, category, attribute, and attribute option:

1. Trim and Unicode NFC when `Normalizer` exists.
2. A cell that is all digits matches the numeric id.
3. Otherwise the comparison is the exact lowercase name or label.
4. No new brand, category, attribute, or option is created.
5. Existing brand and category records are not rewritten.

## Identity

Updates match `variant_sku` after trim and uppercase. Product name is never the update key. Rows in one `product_group` must belong to the same existing product. SKUs from different products in one group are `product_mismatch`.

## Read-only on the way back out

Export writes `product_group` as `product-{id}` so a re-import groups the rows. That value is not a database key. Export writes `status` as `draft` because import is not allowed to publish. The live publication state is left unchanged on update. `media_ids` is exported blank so a round trip does not detach images. Cost is omitted.
