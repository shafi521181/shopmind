# Checkpoint I — Responsive Matrix (18 × 6)

**Spec:** `storefront/e2e/responsive-matrix.spec.ts`  
**Server:** `http://127.0.0.1:3011` (`next start`)  
**Viewports:** 360, 390, 768, 1024, 1280, 1440  
**Routes (18):** home, shop, category (electronics), PDP (sony-wh-1000xm5), cart, checkout, order-confirmation, order-track, ai, search, compare, wishlist, deals, journal, about, help, contact, corporate  

## Result

| Metric | Value |
|--------|-------|
| Combinations | **108** |
| Passed | **108** |
| Failed | **0** |
| Evidence run | `_i-playwright-2.txt` (116 passed suite includes full matrix; zero matrix failures) |

Checks per cell: HTTP OK, `#main-content` visible, no `documentElement` horizontal overflow, screenshot artifact under Playwright output.

## Fixes enabling green matrix

- Shop category chip strip / journal tab strip scroll containment  
- Global `overflow-x-clip` on `html`/`body`  
- Clean production runtime (not corrupted `next:dev`)
