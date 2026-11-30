# Checkpoint M4 — SEO & Merchandising

## SEO

- Product columns + Admin SEO tab + preview card
- Storefront `generateMetadata` uses `seoTitle` / `seoDescription` / canonical when present
- `search_visibility` filters public product listings (PDP by slug still works when published)

## Merchandising

- `product_relations` types: related, upsell, cross_sell
- Self-relations rejected
- Public `ProductDetailResource` exposes related/upsell/cross_sell ID lists
- Storefront mapper sets `relatedProductIds` from API
