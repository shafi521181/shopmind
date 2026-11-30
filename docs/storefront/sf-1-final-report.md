# SF-1 final report

## 1. Pages audited

Homepage, shop, category listing, brand directory, brand detail route, search, deals, product details, journal, FAQ, corporate. Cart, wishlist, and checkout were left on their fixture adapters.

## 2. Fixture sources removed from live mode

- Homepage fixture flag set to false.
- Design product page for `sony-wh-1000xm5`.
- Journal design index and design article fallback.
- FAQ fixture list.
- Corporate fake success when the form endpoint is missing.
- Catalog product lookup fixture fallback while `NEXT_PUBLIC_USE_CATALOG_FIXTURES=false`.
- Best-seller and AI rails no longer reuse featured products.

## 3. API endpoints connected

`/catalog/products`, `/catalog/facets`, `/catalog/products/{slug}`, `/catalog/brands`, `/catalog/categories`, `/cms/pages/home`, `/cms/articles`, `/kb/search`, `/promotions/campaigns/active`.

## 4. Pagination

Shop 12 of 17, page 2 shows the remaining 5. Fashion category 12 of 13. Deals and linen search hide pagination because the totals are under 12.

## 5. CMS

Published homepage drives the home rails. Journal, FAQ, and corporate have no published pages. Empty states are shown. Testimonials are hidden on the published homepage.

## 6. Browser

Desktop checks above passed against live ids and prices. The Sony design slug does not render a fixture product.

## 7. Mobile

Shop at 390 px wide still listed the live 12 products and the pager.

## 8. Performance

Catalog and CMS reads on port 8001 were 35–54 ms in single curl samples. P1 `Env::disablePutenv()` was not changed.

## 9. Automated tests

- Storefront `tsc --noEmit`: exit 0.
- Storefront ESLint: exit 0, 2 pre-existing warnings (`layout.tsx` font, unused `appearance`).
- Storefront Vitest: 120 passed, 33 files.
- Storefront `next build`: exit 0.
- Laravel `PublicCatalog`, `PublicCatalogPagination`, `PublicCatalogStock`: 13 passed.
- Admin tests were not run. No admin contract changed.

## 10. SF-2 blockers

- Storefront cart, wishlist, and checkout still use fixture adapters.
- Add to Bag on the product page is not the live cart API.
- Online payment and COD are not exercised from the storefront.
- Corporate RFQ is not stored until CMS form `corporate_rfq` exists.
- One product image URL still points at port 8000.
