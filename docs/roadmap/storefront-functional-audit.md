# Storefront functional audit

Audit date: 2026-11-20. App: `storefront` (Next.js). API origin in env and `src/config/env.ts` is `http://127.0.0.1:8001`.

`NEXT_PUBLIC_USE_CATALOG_FIXTURES=false` was set in the prior catalog work. Homepage, checkout, and AI fixture flags were still true in `.env.local` at the P1.1 checkpoint (`USE_HOMEPAGE_FIXTURES`, `USE_CHECKOUT_FIXTURES`, `USE_AI_FIXTURES`, `INTEGRATION_MODE=hybrid`). This audit did not flip those flags.

## Pages

| Route | Live API | Dynamic | Gaps |
|---|---|---|---|
| `/` | CMS homepage endpoint exists | Hybrid / fixture capable | `cms-page.ts` can return `source: "fixture"`. |
| `/shop` | Yes when catalog fixtures are off | Product cards from API | Design shell still imports shop fixture types. P1.1 saw 17 live products. |
| `/categories`, `/categories/[slug]` | Category and product APIs | Partial | `CategoryElectronicsView` imports fixture data. |
| `/brands`, `/brands/[slug]` | Brand API | Partial | `BrandsDesignView` imports `brands-design` fixtures. Strict brand reads throw if fixtures are off (`catalog-live.test.ts`). |
| `/search` | Catalog search | Yes when fixtures off | This is keyword catalog search, not proven `/ai/search`. |
| `/products/[slug]` | Product detail API | Yes | Page still imports `product-details` fixtures for the missing-product branch. P1.1 showed live SKU and price for Lumina Acoustic Wireless. Image optimizer timeout to `lh3.googleusercontent.com` is separate from the catalog API. |
| `/deals`, `/deals/[slug]` | Campaign API exists | No | `DealsDesignView` imports `deals-design` fixtures. |
| `/cart` | Cart API exists and is unused here | Fixture | `services/cart.ts` prices fixture products and fixture coupons. |
| `/wishlist` | No wishlist route in `api.php` | Fixture / local | `wishlist/page.tsx` renders `WishlistDesignView` from fixtures. |
| `/checkout` | Checkout API exists and is unused on the fixture path | Fixture | `services/checkout.ts` returns `source: "fixture"` and fixture shipping methods. |
| `/account/*` | Auth API | Unverified this audit | Pages exist: orders, addresses, profile, security, notifications, returns. Not re-browsed. |
| `/orders/track`, `/orders/confirmation` | Customer order API exists | Unverified | Not re-browsed against the one dev order. |
| `/journal`, `/journal/[slug]` | `cms/articles` | Fallback | `BlogGridSection` states journal falls back to Design fixtures when CMS articles are absent. P1 count: `cms_articles` 0. |
| `/compare` | `POST /ai/compare` | Unverified | Page exists. |
| `/ai`, `/ai/floating` | AI session API | Sandbox / fixture | `USE_AI_FIXTURES` was true. Sandbox provider returns fixed text. |
| `/login`, `/register`, `/forgot`, `/reset` | Auth API | Partial | Design copy is present. Live auth not re-tested on the storefront in this audit. |
| `/about`, `/contact`, `/help`, `/help/faq`, `/corporate`, `/returns`, `/policies/[slug]`, `/[slug]`, `/preview/cms` | CMS or fixtures | Mixed | FAQ imports `fixtures/support`. Corporate service can return `source: "fixture"`. |
| `/dev/components` | No | Static gallery | Dev only. |

## Required behaviors

| Behavior | Status |
|---|---|
| Product listing | Live on shop when catalog fixtures are off. Category, brand, and deals shells still contain fixture modules. |
| Product details | Live detail path exists and was seen in P1.1. |
| Variants | Shown from the API on cards and detail. Add-to-cart uses the fixture cart. |
| Filters | Live facets in the catalog service when fixtures are disallowed. |
| Search | Live catalog search. |
| Pagination | Hybrid pagination documented in storefront pagination docs. Not re-clicked this audit. |
| Cart | Fixture. |
| Wishlist | Fixture. No backend. |
| Checkout | Fixture, including invented fixture order messages. |
| Customer account | Pages exist. Live order list unverified. |
| Order tracking | Page exists. Unverified. |
| CMS | API exists. Homepage and journal still fixture-capable. |
| SEO | Product page metadata imports exist. Full SEO not re-tested. |
| Mobile | Premium layouts are responsive by design. This audit did not resize the browser. |

## Static data that must not ship as truth

- `storefront/src/data/fixtures/wishlist-design.ts`
- `storefront/src/data/fixtures/deals-design.ts`
- `storefront/src/data/fixtures/shop-catalogy.ts` and category/brand design fixtures used as view models
- `FIXTURE_COUPONS` and `fixtureShippingMethods` in cart and checkout services
- `CommerceProvider` stock message: "out of stock in the catalog fixture"
- Checkout message: "Duplicate submission ignored — returning the same fixture order."

Catalog reads with `allowFixtures: false` reject when the API is down (`catalog-live.test.ts`). That rule is not applied to cart or checkout.
