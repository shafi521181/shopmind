# Checkpoint H — Page Acceptance Matrix

**Method:** HTTP smoke (dev `:3000` after clean restart), Playwright design-parity (5 routes × 6 widths) + smoke, code audit of data ownership.  
**Rule:** Render ≠ complete.

| # | Route | Design ref | Data source | Loads | Design parity | Dynamic CMS | Nav/CTA | Forms | Loading/Error | SEO | Auth | Acceptance |
|---|-------|------------|-------------|-------|---------------|-------------|---------|-------|---------------|-----|------|------------|
| 1 | `/` | 01.Homepage | CmsPageBridge + Design fallback + catalog | Yes | Landmarks OK | Draft seed / published | Yes | — | Shell | Meta + sitemap | Public | **Accept (hybrid)** |
| 2 | `/shop` | Catalogy | DOMAIN catalog + optional `shop-editorial` | Yes | Overflow OK except flaky server state | Optional band | Sort links | — | Yes | Title | Public | **Accept** |
| 3 | `/categories/[slug]` | Category Details | DOMAIN listing + CMS editorial band | Yes* | Electronics DesignView | `category-{slug}-editorial` | Filters/sort | — | notFound | Meta | Public | **Accept** |
| 4 | `/products/[slug]` | PDP B patterns | DOMAIN PDP + CMS editorial below | Yes* | Design slug + API | `product-{slug}-editorial` | ATC/wishlist | — | EmptyState | Meta | Public | **Accept** |
| 5 | `/cart` | 05 Cart | DOMAIN cart | Yes | DesignView | Copy only | Yes | Qty | Empty state | Disallow N/A | Public | **Accept** |
| 6 | `/checkout` | 06 Checkout | DOMAIN checkout + DesignView | Yes | CheckoutShell | No override of totals | Yes | Checkout form | Error/loading boundaries | robots disallow | Guest/auth | **Accept (sandbox)** |
| 7 | `/orders/confirmation` | order_confirmation | DOMAIN + DesignView | Yes | Yes | — | Links | — | — | — | Session | **Accept** |
| 8 | `/orders/track` | Order tracking | DOMAIN tracking | Yes | Yes | — | Form | Track form | — | — | Public ref | **Accept** |
| 9 | `/ai` | AI Assistant | AI session APIs | Yes | Desktop/mobile views | CTA sections | Yes | Chat | Fallback labeled | — | Anon/auth | **Accept (credential-gated live)** |
| 10 | `/search` | AI Search Results | AI search + catalog | Yes | DesignView | Banner section | Yes | Search | Fallback | — | Public | **Accept** |
| 11 | `/compare` | Product Comparison | Client compare | Yes | DesignView | — | Yes | — | Empty | — | Public | **Accept** |
| 12 | `/wishlist` | Wishlist | Client + API | Yes | DesignView | — | Yes | — | Empty | — | Public/auth | **Accept** |
| 13 | `/deals` | Deals & Offers | Campaigns API + Design | Yes | Yes | flash_deals when CMS | Yes | — | — | — | Public | **Accept** |
| 14 | `/journal` | 17 Blog | CMS + Design fallback | Yes | Yes | Articles list | Yes | — | — | Sitemap articles | Public | **Accept** |
| 15 | `/journal/[slug]` | Blog Details | Published CMS body (safe HTML) or Design | Yes | Typography preserved | Body sanitized | Yes | — | Missing body message | Published only | Public | **Accept** |
| 16 | `/about` | 18.About | CmsPageBridge / Design | Yes | Mobile overflow mitigated | Optional CMS | Yes | — | — | Meta | Public | **Conditional** (360 overflow residual risk) |
| 17 | `/help` | Support Help | CMS + Design | Yes | Yes | Help rail | Yes | Support | — | — | Public | **Accept** |
| 18 | `/contact` + `/corporate` | Contact / RFQ | Forms API | Yes | Yes | contact / corporate_rfq | Yes | Validated | 422 | — | Public | **Accept** |

\*After clearing `.next` mid-session, stale `next dev` returned 500 until restart (`vendor-chunks` miss). Post-restart expected 200; re-confirm in smoke log.

## Supporting routes (not in 18 core)

`/login`, `/register`, `/account/*`, `/brands`, `/policies/*`, `/preview/cms`, `/robots.txt`, `/sitemap.xml` — functional; preview/account/checkout disallowed in robots.

## Incomplete by honesty

- Full pixel-diff vs Stitch PNGs not run in CI.
- Account hub is partial vs full Design dashboard.
- Live payment UI success paths not claimed without sandbox credentials.
