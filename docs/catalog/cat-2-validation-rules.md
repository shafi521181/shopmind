# CAT-2 validation rules

Validation runs during preview. A blocking error stores no executable plan. Rows are not skipped silently. Each issue has a row number, column, code, message, and a trimmed value. Formula values are not copied into the error file.

Blocking codes include `missing_column`, `required`, `invalid_name`, `invalid_sku`, `sku_must_be_text`, `duplicate_sku_in_file`, `sku_exists`, `sku_missing`, `product_mismatch`, `invalid_price`, `compare_at_below_price`, `unknown_brand`, `unknown_category`, `unknown_attribute`, `invalid_attributes`, `duplicate_combination`, `publication_not_allowed`, `unsafe_html`, `invalid_media`, `remote_media_not_allowed`, `invalid_weight`, `formula_rejected`, `file_too_large`, `too_many_rows`, `unsupported_file`, and `unreadable_file`.

`inventory_ignored` is a warning. A file that only has warnings can still be ready, and the stock cell is not written.

Limits: 2 MB and 2,000 data rows. Bangla digits in a price are invalid. Negative prices are invalid. HTML descriptions pass through `RichTextSanitizer` after a script tag has already been rejected.

`CatalogTransferTest` covers the row-level cases on SQLite.
