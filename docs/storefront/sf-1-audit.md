# SF-1 audit

Date: 2026-11-20. API origin remains `http://127.0.0.1:8001`. No checkout work.

## Already live

These pages already loaded the catalog through `loadProductListing` and `useProductListing` (page size 12, hybrid pagination):

| Page | View | Query |
|---|---|---|
| `/shop` | `ShopCatalogyView` | published products |
| `/categories/[slug]` | electronics design view or `ProductListingView` | `category` |
| `/brands`, `/brands/[slug]` | design views over `listBrands` / listing | brand slug |
| `/search` | `AiSearchResultsDesignView` | `q` |
| `/deals` | `DealsDesignView` | `on_sale=1` |
| `/products/[slug]` | live detail, except two design slugs | slug |

Design fixtures were still used for heroes, editorial copy, and AI prompt chips on those views. Product cards in the grids were already mapped from the API. Ratings render only when a product object has them. The mapper does not invent them.

## Fixture paths removed in this checkpoint

| Surface | Before | After |
|---|---|---|
| Homepage product rails | CMS `best_sellers` was filled with featured products. AI rail substituted featured products. | Featured, new arrivals, and on-sale products come from the catalog. Best sellers and AI suggestions stay empty unless a real source returns rows. |
| Homepage testimonials | Seeded CMS quotes rendered as customers. | Hidden on the published page. Preview still shows them for editors. |
| `/products/sony-wh-1000xm5` | `ProductDetailsDesignView` fixture. | Not found. |
| Product lookup | Hybrid mode could return a fixture product after an API error. | With catalog fixtures off, a 404 is not found and other errors throw. |
| `/journal` | `JournalDesignView` when the CMS page is missing. | Empty state, or published articles. |
| `/journal/[slug]` without an article | Design article. | 404. |
| `/help/faq` | `faqItems` fixture. | `GET /kb/search`. Empty when none are published. |
| Corporate RFQ 404 | Returned a fake local reference and `ok: true`. | `ok: false`. Nothing is stored. |
| Homepage fixture flag | `NEXT_PUBLIC_USE_HOMEPAGE_FIXTURES=true` | `false` |

## Left in place

- Cart, wishlist, and checkout fixtures. Those are SF-2.
- Shop, deals, brand, and search design chrome (headlines, lifestyle images, prompt chips). The product grids are API rows.
- Help center, about, contact, and account pages were not in the product-grid scope.
- CMS promo tiles on the homepage (“Fashion edit”, “Listening room”) are published CMS copy with placeholder images, not catalog products.
- Category and brand descriptions that say “Fictional …” are stored on those records. They were not rewritten.
