# Design Inventory — Checkpoint A

**Scan date:** 2026-11-17  
**Source:** `E:\laragon\www\ShopMind AI\Design` (recursive)  
**Constraint:** `/Design` is immutable Stitch source — do not edit.

## Summary

| Category | Count | Notes |
|----------|------:|-------|
| HTML exports | 28 | Single-file Stitch pages |
| PNG screenshots | 28 | One visual reference per HTML family |
| JPG / WebP / SVG / local CSS / JS / fonts | 0 | CDN + inline only |
| Unique remote `aida-public` images (historical) | ~321 | Fragile for production; DesignViews currently hotlink |
| Byte-identical HTML duplicate | 1 | `Ai assantent.html` ≡ `AI Shopping Assistant Mobile.html` |

## Global dependencies (all HTML)

| Dependency | Presence | Production risk |
|------------|----------|-----------------|
| `cdn.tailwindcss.com` | 28/28 | Dev-only; storefront uses built Tailwind v4 tokens |
| Playfair Display + Plus Jakarta Sans | 28/28 | Storefront maps to design tokens; keep Material Symbols |
| Be Vietnam Pro | 2/28 (tracking, confirmation) | Inconsistency — ignore for token system |
| Material Symbols Outlined | 28/28 | Keep |
| Local portable asset pack | 0 | Media library required before CMS publish |

## Shell classification

| Shell meta | Count | Files |
|------------|------:|-------|
| `web_standard` | ~22 | Most commerce/content pages |
| `web_dashboard` | 1 | `12. My Accounts.html` |
| `mobile_tab` | 2 | AI mobile pair (duplicate) |
| Unspecified | 3 | Checkout, Order tracking, order_confirmation |

PNG crops are mostly narrow vertical references. **HTML is structural source of truth; PNG is visual reference.**

## Complete file inventory

| Design file | Pair PNG | Intended route (target) | Page type | Approved decision | Storefront status (2026-11-17) |
|-------------|----------|-------------------------|-----------|-------------------|--------------------------------|
| `01.Homepage.html` | Yes | `/` | Editorial + commerce hub | Primary homepage | Hybrid `HomePageView` + catalog; **CMS sections not mapped to UI** |
| `Catalogy.html` | Yes | `/shop` | PLP catalog | Primary shop | `ShopCatalogyView` Design fixture |
| `flagship_brand_storefront_catalog.html` | Yes | `/brands/[slug]` | Brand storefront | **Brand details** (not shop) | `BrandDetailsDesignView` |
| `Brand.html` | Yes | `/brands` | Brand directory | Primary | `BrandsDesignView` |
| `Category  Details Page.html` | Yes | `/categories/[slug]` | Category PLP | Primary | Design for electronics/audio-tech; else catalog API |
| `04. Product Details.html` | Yes | `/products/[slug]` | PDP | Prefer **Variant B** for qty/AI; A as alt | DesignView for design slugs; else API PDP |
| `04Product Details-2.html` | Yes | `/products/[slug]` | PDP variant B | Preferred PDP patterns | Same route |
| `05. Shopping Cart.html` | Yes | `/cart` | Cart | Primary | `CartDesignView` |
| `06.Checkout.html` | Yes | `/checkout` | Checkout | Presentation only for CMS | `CheckoutDesignView` + domain services |
| `order_confirmation.html` | Yes | `/orders/confirmation` | Post-purchase | Primary | `OrderConfirmationDesignView` |
| `Order tracking.html` | Yes | `/orders/track` | Tracking | Primary | `OrderTrackDesignView` |
| `09.AI Shopping Assistant.html` | Yes | `/ai` | AI studio | Desktop primary | `AiAssistantDesignView` |
| `AI Shopping Assistant Mobile.html` | Yes | `/ai` (responsive) | AI mobile | Mobile layout | `AiAssistantMobileDesignView` |
| `Ai assantent.html` | Yes | — | Duplicate | **Ignore** (typo twin) | Deduplicated |
| `contextual_floating_ai_shopping_concierge_assistant.html` | Yes | Widget / `/ai/floating` | Overlay | Global widget | `FloatingConciergeDesignView` |
| `09. AI Search Results.html` | Yes | `/search` | Search results | Primary | `AiSearchResultsDesignView` |
| `10.Product Comparison.html` | Yes | `/compare` | Compare | Primary | `CompareDesignView` |
| `11. Login.html` | Yes | `/login` | Auth | Primary | `SignInDesignView` |
| `11 Register.html` | Yes | `/register` | Auth | Primary | `RegistrationDesignView` |
| `12. My Accounts.html` | Yes | `/account/*` | Account hub | Primary dashboard | Partial functional account UI (not full DesignView) |
| `14. Wishlist & Saved Items.html` | Yes | `/wishlist` | Wishlist | Primary | `WishlistDesignView` |
| `14. Customer Support & Help Center.html` | Yes | `/help` | Help hub | Primary | `HelpCenterDesignView` |
| `Customer Support & Help Center.png` | — | `/help` | Screenshot | Pair of numbered HTML | — |
| `Deals & Offers.html` | Yes | `/deals` | Campaign hub | Primary | `DealsDesignView` |
| `17 Blog.html` | Yes | `/journal` | Blog index | Primary | `JournalDesignView` |
| `Blog Details.html` | Yes | `/journal/[slug]` | Article | Primary | `BlogDetailsDesignView` (slug ignored) |
| `18.About.html` | Yes | `/about` | About | Primary | `AboutDesignView` |
| `18.Contact .html` | Yes | `/contact` | Contact (+ B2B cues) | Primary | `ContactDesignView` |
| `returns_refunds_policy.html` | Yes | `/returns`, `/policies/{slug}` | Policy hub | Primary | `ReturnsPolicyDesignView` |

## Variant decisions (locked for Checkpoint B+)

| Conflict | Decision | Rationale |
|----------|----------|-----------|
| Catalogy vs flagship brand catalog | Separate routes: `/shop` vs `/brands/[slug]` | Different UX goals |
| PDP A vs B | Implement B patterns; keep A as visual alt | Stronger qty + AI agent |
| AI mobile duplicates | Use `AI Shopping Assistant Mobile.html` only | Identical content |
| Font stacks in Stitch | Map to storefront design tokens | Do not ship CDN Tailwind fonts |

## Asset / dependency risks

1. All hero/product imagery is remote Google AIDA URLs — CMS Media Library must ingest or replace before production publish.
2. No local Design CSS/JS — storefront tokens already exist; CMS styles must use allowlisted layout variants.
3. Filename typos/spaces (`Catalogy`, `18.Contact .html`, `Category  Details`) are Design-only; routes use clean slugs.

## Related prior audit

Supersedes status columns in `docs/design-audit/01-design-inventory.md` (2026-11-16 “Not implemented” is outdated). Structural section notes there remain useful.
