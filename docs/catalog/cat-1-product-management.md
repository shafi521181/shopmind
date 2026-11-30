# CAT-1 product management

Status: IMPLEMENTED. No new product columns.

Staff routes under `/api/v1/staff/catalog/products` create, update, show, delete, duplicate, and transition products. Create starts as `draft`. Required publication checks live in `ProductPublicationService`: at least one active variant, a SKU, and a non-negative price.

Duplicate SKUs return `sku_taken`. Slugs are unique. SEO title and description are stored. Visibility and search visibility already exist.

Unpublished means `draft` or `archived`. Both are absent from `GET /api/v1/catalog/products/{slug}`.

The isolated test created `QA CAT-1 Shirt`, rejected a negative variant price, hid the draft, published it, returned it to draft, published again, archived it, and confirmed the public slug was 404.

Shared MySQL has one published product created in Admin during this session, not by the test suite:

- Name: Pistachio Printed and Appliqued Cotton Saree
- Slug: `pistachio-printed-and-appliqued-cotton-saree`
- Variants: Cyan `PISTACHIO-PRINTED-AND-AP-CYAN` at 230000 minor units, Green `PISTACHIO-PRINTED-AND-AP-GREEN` at 225000 minor units
- Compare-at on both: 250000 minor units
- Public card price: 225000 minor units, BDT, formatted `2250.00`, compare-at `2500.00`
- Availability: `in_stock`
- On-hand 50 and reserved 0 on both variants

Those values were read from MySQL and from `GET /api/v1/catalog/products`. They match.
