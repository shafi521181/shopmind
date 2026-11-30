# 01 — Complete Design Inventory

**Project:** ShopMind AI  
**Source:** `E:\laragon\www\ShopMind AI\Design`  
**Scan date:** 2026-11-16  
**Scope:** Recursive scan of `/Design` only. No files modified.

## Summary

| Category | Count | Notes |
|----------|------:|-------|
| HTML exports | 28 | All Stitch single-file pages |
| PNG screenshots | 28 | One per HTML except Support uses unnumbered PNG name |
| JPG / WebP / SVG | 0 | None in `/Design` |
| Local CSS / JS / font files | 0 | All deps are CDN / inline |
| Unique remote product/editorial images (`lh3.googleusercontent.com`) | 321 | Fragile for production |
| Duplicate HTML pair (byte-identical) | 1 | `Ai assantent.html` ≡ `AI Shopping Assistant Mobile.html` |

## Global dependencies (all HTML)

| Dependency | Type | Presence | Risk |
|------------|------|----------|------|
| `cdn.tailwindcss.com` | JS runtime CSS | 28/28 (3 with forms/container-queries plugins) | Dev-only CDN; not production-safe |
| Google Fonts — Playfair Display | Font | 28/28 | Conflicts with approved DM Serif Display |
| Google Fonts — Plus Jakarta Sans | Font | 28/28 | Conflicts with approved Manrope |
| Google Fonts — Be Vietnam Pro | Font | 2/28 (`Order tracking`, `order_confirmation`) | Extra stack inconsistency |
| Material Symbols Outlined | Icon font | 28/28 | Keep as icon system candidate |
| `fonts.gstatic.com` | Font CDN | Linked via Google Fonts | Network dependency |
| Inline `<style>` + Tailwind config | CSS | 28/28 | Token source of truth for exports |
| Local stylesheets / scripts / images | Asset | **0** | No portable asset pack |
| `maps.google.com` | Embed ref | 1 mention area (Contact-related) | Unverified embed readiness |

## Shell / viewport classification

| Shell meta | Files | Interpretation |
|------------|------:|----------------|
| `web_standard` | 22 | Desktop-first responsive layouts (~1440 max) |
| `web_dashboard` | 1 | Account dashboard (`12. My Accounts.html`) |
| `mobile_tab` | 2 | Mobile AI concierge (duplicate pair) |
| Unspecified (`?`) | 3 | `06.Checkout.html`, `Order tracking.html`, `order_confirmation.html` |

PNG dimensions are mostly narrow vertical crops (often width ≪ 1440, height 1600). Treat **HTML as structural source**; PNGs as **visual reference**, not verified full-bleed desktop captures unless noted.

## File inventory

| Original filename | Type | Intended page (inferred) | Variant | PNG | HTML | Dependencies | Asset issues | Implementation status |
|-------------------|------|--------------------------|---------|:---:|:----:|--------------|--------------|------------------------|
| `01.Homepage.html` | HTML | Homepage | Primary | Yes | Yes | Tailwind CDN, Playfair, Plus Jakarta, Material, 40 remote imgs | Remote images only | Not implemented |
| `01.Homepage.png` | PNG 213×1600 | Homepage screenshot | Primary | — | Pair | — | Narrow crop; not full desktop frame | Reference only |
| `Catalogy.html` | HTML | Shop / All Products | Primary catalog | Yes | Yes | Same stack + 28 remote imgs | Filename typo “Catalogy” | Not implemented |
| `Catalogy.png` | PNG 486×1600 | Shop screenshot | Primary | — | Pair | — | Narrow crop | Reference only |
| `flagship_brand_storefront_catalog.html` | HTML | Shop / Brand storefront | **Conflict variant** vs Catalogy | Yes | Yes | Same + 22 remote imgs | Overlaps Shop + Brand | Decision required |
| `flagship_brand_storefront_catalog.png` | PNG 314×1600 | Flagship catalog | Variant | — | Pair | — | Narrow crop | Reference only |
| `Brand.html` | HTML | Brand listing / directory | Primary | Yes | Yes | Same + 10 remote imgs | — | Not implemented |
| `Brand.png` | PNG 414×1600 | Brand screenshot | Primary | — | Pair | — | Narrow crop | Reference only |
| `Category  Details Page.html` | HTML | Category listing | Primary | Yes | Yes | Same + 31 remote imgs | Double-space in filename | Not implemented |
| `Category  Details Page.png` | PNG 356×1600 | Category screenshot | Primary | — | Pair | — | Narrow crop | Reference only |
| `04. Product Details.html` | HTML | Product details | **PDP Variant A** | Yes | Yes | Same + 19 remote imgs | Nav differs from B | Decision required |
| `04. Product Details.png` | PNG 298×1600 | PDP A screenshot | A | — | Pair | — | Narrow crop | Reference only |
| `04Product Details-2.html` | HTML | Product details | **PDP Variant B** | Yes | Yes | Same + 20 remote imgs | Stronger AI agent / qty patterns | Decision required |
| `04Product Details-2.png` | PNG 253×1600 | PDP B screenshot | B | — | Pair | — | Narrow crop | Reference only |
| `05. Shopping Cart.html` | HTML | Cart | Primary | Yes | Yes | Same + 8 remote imgs | “Ask Lumière AI” brand mix | Not implemented |
| `05. Shopping Cart.png` | PNG 700×1600 | Cart screenshot | Primary | — | Pair | — | Medium width | Reference only |
| `06.Checkout.html` | HTML | Checkout | Primary | Yes | Yes | Same + 3 remote imgs; no shell-type | Guest + “Lumière Club” | Not implemented |
| `06.Checkout.png` | PNG 725×1600 | Checkout screenshot | Primary | — | Pair | — | Medium width | Reference only |
| `order_confirmation.html` | HTML | Order success | Primary | Yes | Yes | + Be Vietnam Pro | Brand: ShopMind + Lumière | Not implemented |
| `order_confirmation.png` | PNG 889×1600 | Confirmation screenshot | Primary | — | Pair | — | Wider crop | Reference only |
| `Order tracking.html` | HTML | Order tracking | Primary | Yes | Yes | + Be Vietnam Pro | Guest tracking cues | Not implemented |
| `Order tracking.png` | PNG 741×1600 | Tracking screenshot | Primary | — | Pair | — | Medium width | Reference only |
| `09.AI Shopping Assistant.html` | HTML | AI Shopping Assistant | Desktop studio | Yes | Yes | Same + 5 remote imgs | Full-page AI | Not implemented |
| `09.AI Shopping Assistant.png` | PNG 1007×1600 | AI studio screenshot | Desktop | — | Pair | — | Wider | Reference only |
| `Ai assantent.html` | HTML | AI Assistant mobile | Mobile | Yes | Yes | `mobile_tab` | **Typo filename**; identical to mobile twin | Duplicate |
| `Ai assantent.png` | PNG 303×1600 | Mobile AI screenshot | Mobile | — | Pair | — | Identical hash to twin PNG | Duplicate |
| `AI Shopping Assistant Mobile.html` | HTML | AI Assistant mobile | Mobile | Yes | Yes | Identical to `Ai assantent.html` | Byte-identical duplicate | Deduplicate in impl |
| `AI Shopping Assistant Mobile.png` | PNG 303×1600 | Mobile AI screenshot | Mobile | — | Pair | — | Identical hash | Duplicate |
| `contextual_floating_ai_shopping_concierge_assistant.html` | HTML | Floating AI widget | Overlay pattern | Yes | Yes | Same + 6 remote imgs | Page-agnostic widget | Component, not route |
| `contextual_floating_ai_shopping_concierge_assistant.png` | PNG 1440×1600 | Floating AI screenshot | Overlay | — | Pair | — | Closest to desktop width | Reference only |
| `09. AI Search Results.html` | HTML | AI Search Results | Primary | Yes | Yes | Same + 15 remote imgs; heavy filters | Space after `09.` | Not implemented |
| `09. AI Search Results.png` | PNG 461×1600 | AI search screenshot | Primary | — | Pair | — | Narrow crop | Reference only |
| `10.Product Comparison.html` | HTML | Product Comparison | Primary | Yes | Yes | Same + 6 remote imgs | — | Not implemented |
| `10.Product Comparison.png` | PNG 568×1600 | Compare screenshot | Primary | — | Pair | — | Narrow crop | Reference only |
| `11. Login.html` | HTML | Login | Primary | Yes | Yes | Same + 1 remote img | Heavy LUMIÈRE branding | Not implemented |
| `11. Login.png` | PNG 1600×1541 | Login screenshot | Primary | — | Pair | — | Near-square; better preview | Reference only |
| `11 Register.html` | HTML | Register | Primary | Yes | Yes | Same + 1 remote img | Missing dot after 11 | Not implemented |
| `11 Register.png` | PNG 1600×1590 | Register screenshot | Primary | — | Pair | — | Near-square | Reference only |
| `12. My Accounts.html` | HTML | My Account | Primary dashboard | Yes | Yes | `web_dashboard` + 11 remote imgs | Nested order/address depth limited | Partial coverage |
| `12. My Accounts.png` | PNG 647×1600 | Account screenshot | Primary | — | Pair | — | Medium width | Reference only |
| `14. Wishlist & Saved Items.html` | HTML | Wishlist | Primary | Yes | Yes | Same + 24 remote imgs | Numbered 14 but maps to template 13 | Not implemented |
| `14. Wishlist & Saved Items.png` | PNG 726×1600 | Wishlist screenshot | Primary | — | Pair | — | Medium width | Reference only |
| `14. Customer Support & Help Center.html` | HTML | Support / Help | Primary | Yes | Yes | Same + 2 remote imgs | Shares number 14 with Wishlist | Not implemented |
| `Customer Support & Help Center.png` | PNG 499×1600 | Support screenshot | Primary | — | HTML pair (prefix differs) | — | PNG name omits `14.` | Reference only |
| `Deals & Offers.html` | HTML | Deals & Offers | Primary | Yes | Yes | Same + 23 remote imgs | — | Not implemented |
| `Deals & Offers.png` | PNG 372×1600 | Deals screenshot | Primary | — | Pair | — | Narrow crop | Reference only |
| `17 Blog.html` | HTML | Journal / Blog | Listing | Yes | Yes | Same + 5 remote imgs | — | Not implemented |
| `17 Blog.png` | PNG 299×1600 | Blog screenshot | Listing | — | Pair | — | Narrow crop | Reference only |
| `Blog Details.html` | HTML | Blog article | Detail | Yes | Yes | Same + 15 remote imgs | Unnumbered | Not implemented |
| `Blog Details.png` | PNG 262×1600 | Article screenshot | Detail | — | Pair | — | Narrow crop | Reference only |
| `18.About.html` | HTML | About | Primary | Yes | Yes | Same + 11 remote imgs | — | Not implemented |
| `18.About.png` | PNG 255×1600 | About screenshot | Primary | — | Pair | — | Narrow crop | Reference only |
| `18.Contact .html` | HTML | Contact (+ B2B cues) | Primary | Yes | Yes | Same + 2 remote imgs | Trailing space in filename | Not implemented |
| `18.Contact .png` | PNG 357×1600 | Contact screenshot | Primary | — | Pair | — | Narrow crop | Reference only |
| `returns_refunds_policy.html` | HTML | Returns & Refunds policy | Policy | Yes | Yes | Same + 1 remote img | Only dedicated policy screen | Not implemented |
| `returns_refunds_policy.png` | PNG 425×1600 | Policy screenshot | Policy | — | Pair | — | Narrow crop | Reference only |

## Missing from `/Design` (verified absent)

- Dedicated Corporate / Bulk Orders page export  
- Dedicated FAQ page export (FAQ blocks exist inside Support)  
- Dedicated Password recovery / reset page export (Login has “Forgot” affordance)  
- Dedicated Privacy Policy / Terms of Service page exports (footer links only)  
- Local font files, icon SVGs, product image pack  
- Admin UI designs  

## Unverified items

- Live rendering fidelity of remote `lh3` images (network/expiry not tested in this phase).  
- Exact WCAG contrast ratios (token-level audit only; see `07-responsive-accessibility.md`).  
- Interactive JS behavior beyond static markup (Stitch pages are mostly static HTML).  

## Implementation status (Phase 00)

All storefront/admin/API code: **not started**. Inventory is documentation-only.
