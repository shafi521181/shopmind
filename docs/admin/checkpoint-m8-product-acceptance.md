# Checkpoint M8 — Product Management (PIM) Acceptance

## Executed Checks
1. **Defect Discovered & Fixed During M8**:
   - `BrandService::delete()` had a PHP syntax `ParseError` (`if ($brand->products()->exists())` spliced inside `$this->audit->record(...)`), which broke `GET /staff/catalog/brands` (`500`) inside `ProductEditorPage` and `BrandsPage`. Fixed in `BrandService.php` and added case-insensitive duplicate brand name protection (`422 brand_duplicate_name`).
   - Added explicit `htmlFor`/`id` bindings on `ProductEditorPage.tsx` `<textarea>` controls (`Short description`, `Full description`, `Meta description`), reducing unlabeled inputs on Product Editor to **0 / 16**.
2. **Product PIM Capabilities Verified (`M4ProductPimTest`, `M8AcceptanceRegressionTest`, Live Browser `#14`)**:
   - Create wizard (`/commerce/catalog/products/new`) and full 10-tab Editor (`/commerce/catalog/products/14`): Basic, Pricing (BDT minor, cost, compare-at, margin), Variants, Inventory, Media (upload + reorder + alt text), Specifications, Shipping (`package_weight_grams`, dimensions, fragile, warranty), SEO (`seo_title`, `seo_description`, `canonical_url`), Merchandising (related/upsell/cross-sell), AI Tools (sandbox draft suggest).
   - Duplicate product as draft, publish/unpublish/archive transitions, and order-referenced variant deletion guard (`422` enforced when variant exists in `order_items`).
   - Storefront public PDP endpoint (`GET /api/v1/catalog/products/{slug}`) reflects saved SEO, variants, specifications, and pricing without exposing cost or warehouse counts.
3. **Storefront SSR Observation**:
   - `http://127.0.0.1:3000/products/m4-acceptance-widget` returns `200 OK`; in default local `.env.local`, `NEXT_PUBLIC_USE_CATALOG_FIXTURES=true` serves fixture catalog views unless switched to `false` for live production catalog rendering.

## Deferred Capability (Documented)
- **Bulk Color × Size Variant Combination Matrix Generator UI**: Still deferred beyond M4–M8 (explicitly outside M8 scope; single/individual variant CRUD and bulk product status operations are fully implemented and verified).
