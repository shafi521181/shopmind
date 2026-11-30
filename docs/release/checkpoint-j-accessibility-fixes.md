# Checkpoint J — Accessibility Fixes

## Shared / infrastructure

| Change | Files |
|--------|-------|
| Material Symbols via `data-ms` + CSS `::before` (no ligature text nodes) | `storefront/src/app/globals.css`, `MaterialSymbol.tsx`, `cms/sections/Ms.tsx` |
| All DesignView local `Ms` helpers converted to self-closing `data-ms` spans | About, AI (×4), Auth (×2), Brands (×2), Cart, Categories (×2), Checkout (×3), Compare, Deals, Journal (×2), PDP, Returns, Contact, Help, Wishlist |
| Outline / outline-variant darkened for AA (from I, retained) | `globals.css`, `tokens.css` |

## Component fixes (J delta after I)

| Component | Fix |
|-----------|-----|
| `CategoryElectronicsView` / product card | RC1 resolved by `data-ms` (aria-hidden alone insufficient for axe) |
| `ProductDetailsDesignView` | Qty ± `aria-label`; film play `aria-label`; 4K Reel opacity→bg alpha; Living Icon `text-on-secondary-container` |
| `CartDesignView` | District / Thana / Postal `htmlFor`+`id`; promo `aria-label` |
| `CheckoutDesignView` | Contact + address inputs/selects/textarea labeled with `htmlFor`+`id` |
| `DealsDesignView` | Category/price/discount/sort selects named |
| `HelpCenterDesignView` | Priority chip `text-on-surface-variant` (was `tertiary-fixed-dim`) |
| `FloatingCartTab` | Retained I name alignment with visible item+money text |

## Not changed

- Brand primary violet / secondary orange cores  
- Stitch layout structure and DesignView composition  
- Commerce business logic  
- Axe rules / Playwright assertions (no skips)

## Verification

- Playwright `e2e/accessibility.spec.ts`: **13/13 PASS** (`--workers=1`, `:3011`)  
- Smoke axe routes (incl. `/deals`, `/brands`, sorts): **PASS**  
- Live axe diagnose on previously failing 8 routes: **0** serious/critical  
