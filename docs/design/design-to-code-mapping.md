# Design → Code Mapping — Checkpoint A

**Date:** 2026-11-17  
Traceability: Design file → Route → Current renderer → Backend → Admin → Gap.

| Design file | Route | Frontend renderer | Backend today | Admin today | Dynamic CMS status |
|-------------|-------|-------------------|---------------|-------------|--------------------|
| `01.Homepage.html` | `/` | `HomePageView` + `getHomepagePayload()` | `GET /api/v1/cms/homepage` (sections not mapped to UI) | Homepage Manager | **Gap:** map sections → components |
| `Catalogy.html` | `/shop` | `ShopCatalogyView` fixture | Catalog search APIs | — | Need CMS intro + DOMAIN PLP |
| `Category  Details Page.html` | `/categories`, `/categories/[slug]` | Electronics DesignView or `ProductListingView` | Catalog | — | Category landing CMS |
| `Brand.html` | `/brands` | `BrandsDesignView` | Brands list API (unused by DesignView) | — | CMS brand directory |
| `flagship_brand_storefront_catalog.html` | `/brands/[slug]` | `BrandDetailsDesignView` | Brand + products APIs (unused) | — | Brand landing CMS |
| `04. Product Details*.html` | `/products/[slug]` | DesignView or `ProductDetailView` | Catalog/Inventory/Pricing | Product admin (catalog) | Editorial blocks CMS only |
| `05. Shopping Cart.html` | `/cart` | `CartDesignView` | Cart APIs | — | Presentation CMS only |
| `06.Checkout.html` | `/checkout` | `CheckoutDesignView` | Checkout/Payments | — | Labels only |
| `order_confirmation.html` | `/orders/confirmation` | `OrderConfirmationDesignView` | Orders | — | Template CMS later |
| `Order tracking.html` | `/orders/track` | `OrderTrackDesignView` | Orders | — | Template CMS later |
| `09.AI Shopping Assistant.html` | `/ai` | `AiAssistantDesignView` | AI APIs | AI admin | Landing copy CMS |
| `AI Shopping Assistant Mobile.html` | `/ai` | `AiAssistantMobileDesignView` | AI APIs | — | Same |
| `contextual_floating_ai_...html` | widget / `/ai/floating` | `FloatingConciergeDesignView` | AI | — | Global CMS |
| `09. AI Search Results.html` | `/search` | `AiSearchResultsDesignView` | Search/AI | — | Landing CMS |
| `10.Product Comparison.html` | `/compare` | `CompareDesignView` | Compare (if any) | — | Shell CMS |
| `11. Login.html` | `/login` | `SignInDesignView` | Auth Sanctum | — | Optional marketing CMS |
| `11 Register.html` | `/register` | `RegistrationDesignView` | Auth | — | Optional |
| `12. My Accounts.html` | `/account/*` | Functional account UI | Account APIs | CRM | Design parity incomplete |
| `14. Wishlist...html` | `/wishlist` | `WishlistDesignView` | Wishlist | — | Shell CMS |
| `14. Customer Support...html` | `/help` | `HelpCenterDesignView` | Orders for rail | Support | CMS help topics |
| `Deals & Offers.html` | `/deals` | `DealsDesignView` | Promotions | Growth/promotions | HYBRID |
| Campaign detail | `/deals/[slug]` | Campaign fixtures + products | Promotions | — | HYBRID |
| `17 Blog.html` | `/journal` | `JournalDesignView` | `GET /cms/articles` **unused** | Articles | Wire articles API |
| `Blog Details.html` | `/journal/[slug]` | `BlogDetailsDesignView` (slug ignored) | `GET /cms/articles/{slug}` **unused** | Articles | Wire article by slug |
| `18.About.html` | `/about` | `AboutDesignView` | `GET /cms/pages/{slug}` **unused** | Pages builder | Wire page by slug |
| `18.Contact .html` | `/contact` | `ContactDesignView` | Forms/CRM partial | — | CMS + form submissions |
| Corporate | `/corporate` | RFQ UI | B2B APIs | B2B | Presentation CMS |
| `returns_refunds_policy.html` | `/returns`, `/policies/*` | `ReturnsPolicyDesignView` | Policies fixtures / pages | Pages | CMS policies |
| FAQ | `/help/faq` | Fixture FAQ | — | — | CMS FAQ groups |
| Password reset | `/forgot-password`, `/reset-password` | Functional | Auth | — | No Design export |

## Backend CMS surface (exists)

| Method | Endpoint | Role |
|--------|----------|------|
| GET | `/api/v1/cms/homepage` | Public homepage sections |
| GET | `/api/v1/cms/pages/{slug}` | Public page |
| GET | `/api/v1/cms/articles` | Public articles |
| GET | `/api/v1/cms/articles/{slug}` | Public article |
| GET | `/api/v1/cms/redirects/resolve` | Redirect resolve |
| * | `/api/v1/staff/cms/pages*` | Staff CRUD + workflow |
| POST | `/api/v1/staff/cms/pages/{page}/sections` | Upsert section |
| POST | `.../submit|approve|publish` | Workflow |
| GET/POST | `.../revisions`, `.../rollback` | History (page scalars) |
| * | `/api/v1/staff/cms/articles*` | Article workflow |
| POST | `/api/v1/staff/cms/redirects` | SEO redirects |

## Storefront CMS clients

| Client | File | Used by |
|--------|------|---------|
| `liveHomepage` | `services/live/cms-api.ts` | Homepage service only |
| `liveCmsPage` | same | **Unused** |
| `liveCmsArticle(s)` | same | **Unused** |

## Missing rendering architecture

```
PageRenderer → SectionRegistry → SectionRenderer → SectionComponent → DataSource
```

**Status:** Not present in storefront or admin. Required for Checkpoint D.

## Database entities (CMS-related, existing)

| Table | Purpose |
|-------|---------|
| `cms_pages` | Pages + SEO + workflow + locale |
| `cms_sections` | Per-page sections JSON `content` + `sort_order` |
| `cms_articles` | Blog / buying_guide / editorial |
| `cms_revisions` | Snapshots |
| `seo_redirects` | Path redirects |
| `product_media` | Catalog only (not CMS library) |

**Not existing:** navigation menus, CMS media assets, section templates, global sections, publication schedules, approval request queue table, form definitions/submissions (CMS), content translation rows beyond locale columns.
