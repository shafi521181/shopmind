# Checkpoint M6 — Categories

## Implemented & Verified

- **API (`AdminCategoryController` + `CategoryService`):**
  - `?light=1` returns flat minimal selector fields (`id, parent_id, name, slug, is_active, sort_order`).
  - `?paginated=1` supports server-side search, `is_active` filter, allowlisted sorting, and `withCount('products')`.
  - Default endpoint retains full tree compatibility.
  - Added SEO fields (`seo_title`, `seo_description`, `seo_keywords`) and `POST /staff/catalog/categories/bulk-visibility`.
  - `syncAttributes` uses `['present', 'array']` so clearing all attribute links with `[]` succeeds cleanly.
- **Integrity Guards:**
  - `assertValidParent()` blocks hierarchy cycles.
  - `CategoryService::delete()` blocks deleting categories that still have children (`category_has_children`) OR assigned products (`category_has_products`).
- **Admin UI (`CategoriesPage`):** Server table + Edit Drawer (parent selector excluding self, description, image, SEO, sort order, visibility, homepage toggle, category attributes assignment) + multi-select visibility bulk bar.
