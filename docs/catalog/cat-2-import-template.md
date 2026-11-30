# CAT-2 import template

`GET /api/v1/staff/catalog/transfers/template?format=csv` and `format=xlsx` return a file body in JSON. The admin button downloads the CSV template. The example row is synthetic and is not inserted by the download.

## Columns

| Column | Required | Notes |
| --- | --- | --- |
| product_group | Yes | Stable in-file key. Rows with the same group become one product. |
| product_name | Yes | Max 255. Not an update key. |
| product_slug | No | ASCII slug. A Bangla-only name falls back to the group key. |
| brand | Yes | Existing brand id or exact name. |
| category | Yes | Existing category id or exact name. |
| summary | No | Max 1000 characters. |
| description | No | Sanitized. A script tag is rejected. |
| status | No | Empty or `draft` only. |
| variant_sku | Yes | Text. Unique. Max 64. |
| variant_name | No | Falls back to the SKU. |
| variant_attributes | No | `Color=Green;Size=M` using existing attribute options. |
| price | Yes | Non-negative ASCII decimal such as `1250.00`. Stored as minor units. |
| compare_at_price | No | Must be greater than or equal to price when present. |
| weight_grams | No | Whole grams. |
| media_ids | No | Existing ids on that product. Remote URLs are rejected. |
| seo_title | No | Max 255. |
| seo_description | No | Max 500. |

`stock_quantity` is recognized only so it can be rejected as a write. It is not a template column. `cost_amount_minor` is never in the template or the export.

The example name is `নমুনা ডেস্ক ল্যাম্প` and the example SKU is `SAMPLE-LAMP-GREEN`.
