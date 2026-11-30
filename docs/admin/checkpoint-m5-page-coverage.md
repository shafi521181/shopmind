# Checkpoint M5 — Storefront Page Coverage (18 Templates)

| # | Template / Area | Route | CMS Coverage | Locked Domain Boundary |
|---|---|---|---|---|
| 1 | Homepage | `/` | **Full CMS (`CmsPageBridge slug="home"`)**; Design fallback when draft | Live catalog rails & AI recommendations stay API-owned |
| 2 | Shop | `/shop` | Optional editorial (`shop-editorial`) above listing | Listing, facets, sort, pagination stay Catalog-owned |
| 3 | Categories | `/categories`, `/categories/[slug]` | Optional editorial (`categories-editorial`, `category-{slug}-editorial`) | Product grid & filters stay Catalog-owned |
| 4 | Product Details | `/products/[slug]` | Optional below-fold (`product-{slug}-editorial`) | Price, variants, stock, ATC stay Catalog/Inventory-owned |
| 5 | Cart | `/cart` | Safe info banner (`cart-info-banner`) | Cart items, quantities, totals stay Cart-owned |
| 6 | Checkout | `/checkout` | Safe info banner (`checkout-info-banner`) | Shipping, payment methods, order creation locked |
| 7 | Order Success / Track | `/orders/confirmation`, `/orders/track` | Locked transactional | Order status & payment state strictly backend-owned |
| 8 | AI Assistant | `/ai`, `/ai/floating` | Optional editorial (`ai-editorial`) | AI sessions & grounding strictly backend-owned |
| 9 | AI Search | `/search` | Optional editorial (`search-editorial`) | Search query & catalog matches backend-owned |
| 10 | Comparison | `/compare` | Optional editorial (`compare-editorial`) + `comparison_matrix` type | Product specs remain Catalog-owned |
| 11 | Auth | `/login`, `/register`, `/forgot-password`, `/reset-password` | Locked auth | Sanctum/session/password flows never CMS-owned |
| 12 | Account | `/account/*` | Safe info banner (`account-info-banner`) on `/account` | Profile, addresses, orders, security locked |
| 13 | Wishlist | `/wishlist` | Locked customer state | Wishlist items customer-owned |
| 14 | Help Center & FAQ | `/help`, `/help/faq` | **Full CMS (`CmsPageBridge slug="help"`)** + `help-faq-editorial` | Order rail links stay Orders-owned |
| 15 | Corporate | `/corporate` | Optional editorial (`corporate-editorial`) | RFQ form submission handled via `corporate_rfq` |
| 16 | Deals | `/deals`, `/deals/[slug]` | Optional editorial (`deals-editorial`) | Campaigns & discount quotes strictly Promotions-owned |
| 17 | Journal | `/journal`, `/journal/[slug]` | **Full CMS (`CmsPageBridge slug="journal"`)** + article renderer | Article workflow RBAC-enforced |
| 18 | About, Contact, Brands, Policies & Custom | `/about`, `/contact`, `/returns`, `/policies/[slug]`, `/brands`, `/brands/[slug]`, `/[slug]` | **Full CMS** (`about`, `contact`, `returns`, custom `[slug]`) + editorial bands (`brands`) | SEO redirects resolved via `/cms/redirects/resolve` |
