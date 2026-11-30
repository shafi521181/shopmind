# Checkpoint G — Page Migration Matrix

| Route | Stitch / Design | CMS | Commerce | Status |
|-------|-----------------|-----|----------|--------|
| `/` | 01.Homepage | `home` PageRenderer | Catalog/promo/AI rails | Bridge + draft seed |
| `/shop` | Catalogy | `shop-editorial` overlay | Catalog PLP | DOMAIN + optional CMS |
| `/categories/*` | Category Details | — | Catalog | DOMAIN (editorial deferred) |
| `/brands`, `/brands/*` | Brand pages | — | Brands API | DesignView / DOMAIN |
| `/products/*` | PDP | — | Catalog/cart | DOMAIN |
| `/cart` `/checkout` `/orders/*` | — | copy only | Cart/checkout | DOMAIN |
| `/ai` `/search` | AI designs | CTA sections | AI APIs | HYBRID |
| `/compare` `/wishlist` | — | — | Client services | Working |
| `/about` | About | CmsPageBridge | — | CMS + Design fallback |
| `/journal` | Journal | CmsPageBridge | Articles | CMS + Design fallback |
| `/journal/[slug]` | Blog Details | Title/excerpt CMS | — | Metadata + banner; body Design |
| `/help` | Help | CmsPageBridge | Orders (help rail) | CMS + Design fallback |
| `/contact` `/policies/*` | — | forms/policies | — | Partial |
| `/corporate` | Corporate | form `corporate_rfq` | — | API form submit |
| `/deals` | Deals | flash_deals when on CMS pages | Campaigns | Design + API |
| Auth / account | — | — | Auth APIs | DOMAIN |
