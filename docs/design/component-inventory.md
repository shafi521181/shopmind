# Component Inventory — Checkpoint A

**Date:** 2026-11-17  
Maps Design patterns → storefront code reality → CMS admin editor need.

Legend: ● implemented Design parity · ◐ partial · ○ missing for dynamic CMS

---

## Layout / global

| Component | Design sources | Storefront today | CMS editor needed |
|-----------|----------------|------------------|-------------------|
| AnnouncementBar | Most pages | Shell-owned | ○ Global section |
| SiteHeader / nav | Most | `StorefrontShell` | ○ Navigation manager |
| SearchBar (NL) | Header, Search | Shell + `/search` | ◐ Config only |
| AIEntryPoint / launcher | Many + floating | AILauncher + FloatingConcierge | ◐ |
| SiteFooter | Most | Shell | ○ |
| Breadcrumb | PLPs, PDP, content | Mixed PageBreadcrumbs / Design | ◐ |
| LocaleCurrencySwitcher | Utility bars | Partial / mocked in Design | ○ |

---

## Commerce

| Component | Design sources | Storefront today | Dynamic CMS |
|-----------|----------------|------------------|---------------|
| ProductCard | Homepage, PLPs, Deals, AI | Catalog + Design fixtures | HYBRID rail |
| ProductGallery / Price / Variant / Qty | PDP | DesignView + API PDP | DOMAIN |
| CartItem / OrderSummary | Cart, Checkout | DesignViews + services | DOMAIN |
| FilterPanel / Sort | Shop, Category, Search, Brand catalog | Design + catalog | DOMAIN |
| BrandTile / BrandDirectory | Brands, Homepage | BrandsDesignView | HYBRID |
| CategoryBentoCard | Homepage | HomePageView | HYBRID |
| DealCard / PromoBanner | Deals, Homepage | DealsDesignView | HYBRID |
| CompareTable | Compare, Brand matrix | CompareDesignView | ◐ |

---

## AI

| Component | Design sources | Storefront today | Notes |
|-----------|----------------|------------------|-------|
| AIChatPanel | `/ai` desktop+mobile | AiAssistant*DesignView | DOMAIN AI behind |
| AIRecommendationCard | Homepage, AI | Fixtures / AI APIs | HYBRID |
| FloatingAIAssistant | Floating design | FloatingConciergeDesignView | Global |
| NaturalLanguageSearch | Search results | AiSearchResultsDesignView | DOMAIN |
| AIExplanation | PDP, Search | Embedded in DesignViews | CMS copy + AI facts |

---

## Account / auth

| Component | Design sources | Storefront today | Notes |
|-----------|----------------|------------------|-------|
| AuthForm | Login, Register | SignIn / Registration DesignViews | DOMAIN auth |
| AccountSidebar / OrderStatus | My Accounts | Functional account routes | Not full Design parity |
| WishlistCard | Wishlist | WishlistDesignView | DOMAIN |
| Password recovery | — | Functional pages; **no Stitch export** | Keep functional UI |

---

## Content / support

| Component | Design sources | Storefront today | CMS path |
|-----------|----------------|------------------|----------|
| EditorialHero | About, Brand, Journal, Deals | *DesignView fixtures | ○ CMS hero |
| ArticleCard / ArticleBody | Journal | Journal / BlogDetails DesignViews | ○ Articles API unused on FE |
| FAQAccordion | Help, Contact | HelpCenterDesignView | ○ |
| HelpCategoryGrid | Help | HelpCenterDesignView | ○ |
| ContactChannelList | Help, Contact | DesignViews | ○ |
| NewsletterSignup | Homepage, Journal | Partial | ○ Form module |
| PolicyContentLayout | Returns/policies | ReturnsPolicyDesignView | ○ CMS page |
| CorporateInquiryForm | Contact / Corporate | Contact + corporate RFQ | ◐ |
| TrustStrip / TestimonialCard | Homepage, Brand, Help | Embedded fixtures | ○ |

---

## Page-level DesignViews (parity layer)

These are **fixture-driven** presentations (hardcoded editable strings). They are the migration source for CMS section schemas — not the long-term source of truth.

| DesignView | Feature folder |
|------------|----------------|
| AboutDesignView | `features/about` |
| BrandsDesignView / BrandDetailsDesignView | `features/brands` |
| CartDesignView | `features/cart` |
| Checkout / OrderConfirmation / OrderTrack | `features/checkout` |
| CompareDesignView | `features/compare` |
| ContactDesignView | `features/support` |
| HelpCenterDesignView | `features/support` |
| DealsDesignView | `features/deals` |
| JournalDesignView / BlogDetailsDesignView | `features/journal` |
| ProductDetailsDesignView | `features/pdp` |
| ReturnsPolicyDesignView | `features/content` |
| SignIn / Registration | `features/auth` |
| WishlistDesignView | `features/wishlist` |
| AiAssistant* / AiSearch / FloatingConcierge | `features/ai` |
| ShopCatalogyView / CategoryElectronicsView | catalog (non-*DesignView* name) |

---

## Admin CMS UI components (existing)

| Admin surface | Path | Capability |
|---------------|------|------------|
| Page directory | `admin/src/features/cms/PageDirectoryPage.tsx` | List/create pages |
| Section builder (form) | `SectionBuilderPage.tsx` | Upsert section key/type/sort JSON fields |
| Homepage manager | `HomepageManagerPage.tsx` | Inspect homepage sections |
| Articles | `ArticlesPage.tsx` | Blog/buying guide workflow |
| Media page | `CmsMediaPage.tsx` | **Local path list only — no upload API** |
| SEO redirects | `SeoPage.tsx` | Create redirects |
| Localization | `LocalizationPage.tsx` | Locale inventory read |

**Missing admin components for Checkpoint E:** three-panel visual builder, DnD reorder, live preview iframe, section library, global sections, media upload/focal point, publishing calendar, approval queue UX, revision diff UI.
