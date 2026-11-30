# CAT-1 brand management

Status: IMPLEMENTED. No schema change.

`BrandService` creates and updates name, unique slug, description, logo path, active flag, and SEO fields. A duplicate name returns `brand_duplicate_name`. Delete of a brand that still has products returns `brand_has_products`.

Public brand and catalog filters list active brands only. The existing public tests cover an inactive brand.

The isolated test created `QA CAT-1 House` and blocked its deletion while a product pointed at it.

The shared database contains one operator-created brand, `Aarong` / `aarong`. It was not modified.
