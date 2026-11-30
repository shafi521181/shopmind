# CAT-1 architecture audit

The catalog already lives in Laravel services, not in new models. CAT-1 reused it.

| Area | Status | Evidence |
| --- | --- | --- |
| Products, variants, categories, brands | IMPLEMENTED | Migrations, `ProductCatalogService`, `CategoryService`, `BrandService` |
| Attributes and options | IMPLEMENTED | `attributes`, `attribute_options`, `product_attribute_values` |
| Media | IMPLEMENTED | `MediaService` MIME allow-list, 5 MB cap, UUID filenames |
| Inventory link | IMPLEMENTED | `inventory_balances` per variant. Reservation stays in COM-1 checkout |
| Publication | IMPLEMENTED | `draft`, `published`, `archived`. No separate unpublished enum. Unpublish is a return to draft |
| Public filtering | IMPLEMENTED | `Product::scopePublished` plus search visibility |
| Admin RBAC | IMPLEMENTED | `staff:catalog.manage` |
| Pricing minor units | IMPLEMENTED | `price_amount_minor`, BDT, `PricePresenter` |
| Variant combination uniqueness | IMPLEMENTED | `duplicate_variant_combination` |
| SKU uniqueness | IMPLEMENTED | `sku_taken` |
| CSV product import | MISSING | No catalog import route. Deferred to CAT-2 |
| Catalog CSV export | MISSING | Finance, CRM, and analytics export exist. Product export does not. Deferred to CAT-2 |
| Full-text or vector index | MISSING | SQL `LIKE` search. Not started. AI-2 is out of scope |
| Scheduled publish | MISSING | `published_at` must be in the past for public visibility. No scheduler was added |

Relationships are the existing foreign keys. Deleting a category or brand that still has products is rejected. A category cannot parent itself or its descendant.

Public list eager-loads brand, category, media, active variants, and balances. The isolated acceptance test kept that list under 25 queries.

Shared MySQL at the end of CAT-1, after the operator created a product in Admin: 1 published product, 1 category, 1 brand, 1 user. This checkpoint did not insert those rows.
