# CAT-2 export

`POST /api/v1/staff/catalog/transfers/export` accepts `format` of `csv` or `xlsx`, plus optional `ids` (max 500), `category_id`, `brand_id`, `status`, and `product_type`. The query is capped at 2,000 products. CSV is UTF-8 with a BOM. XLSX is returned base64-encoded inside JSON. Every SKU cell is inline text.

Each variant is one row. Products without variants still emit one row. Columns match the import template. Cost is not selected. Supplier data is not selected.

An unchanged export re-imported with `upsert` matched the existing SKU in `CatalogTransferTest` and left the product count at 1. The leading-zero SKU `00123` survived CSV and XLSX.

Date-range export is not implemented. The product index used by the admin is still limited to the page the bulk screen loads (100 products) for selection. The export endpoint itself can take explicit ids or a status filter.
