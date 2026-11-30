# CAT-1 category management

Status: IMPLEMENTED. No schema change.

`CategoryService` creates and updates categories with a unique slug, description, image path, sort order, active flag, and parent id. SEO title and description columns exist from the phase-14 migration and are accepted by the existing admin form.

Nested categories are supported. Setting a parent to the category itself or to a descendant returns `invalid_parent`. Delete returns `category_has_children` or `category_has_products` instead of cascading.

Inactive categories are omitted from the public category list. Storefront routes remain `/categories` and `/categories/{slug}`.

The isolated test created a parent and child, rejected a cycle, and blocked deletion of the child after a product referenced it. That data stayed in sqlite.

The shared database contains one operator-created category, `saree` / `saree`. It was not modified.
