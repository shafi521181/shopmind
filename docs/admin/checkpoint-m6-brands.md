# Checkpoint M6 — Brands

## Implemented & Verified

- **Schema & API:** Added `website_url`, `seo_title`, `seo_description`, `seo_keywords` on `brands`; `BrandResource` exposes `products_count` and associated product previews on `GET /staff/catalog/brands/{brand}`.
- **Guards:**
  - `BrandService::create` / `update` reject duplicate brand names case-insensitively (`422 brand_name_taken`).
  - `BrandService::delete` blocks deleting brands with assigned products (`422 brand_has_products`).
  - Added `POST /staff/catalog/brands/bulk-visibility` (audited).
- **Admin UI (`BrandsPage`):** Preserved M3 server table, added `is_active` filter, product counts, bulk enable/disable bar, and full View/Edit Drawer (name, slug, logo, website, description, SEO, active toggle, linked products list).
