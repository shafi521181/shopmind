# Checkpoint J — Accessibility Failure Inventory

**Date:** 2026-11-17  
**Source:** Checkpoint I axe suite (21 failing assertions) + live axe diagnosis on `next start :3011`.

## Shared root causes

| ID | Root cause | Axe rules | Severity | Fix strategy |
|----|------------|-----------|----------|--------------|
| RC1 | Material Symbols ligature **text nodes** counted as visible label content even with `aria-hidden` | `label-content-name-mismatch` | serious | Emit icons via CSS `content: attr(data-ms)` (no text nodes) |
| RC2 | Floating bag / AI name ≠ visible text | `label-content-name-mismatch` | serious | Align `aria-label` with visible strings (from I/J) |
| RC3 | Icon-only controls missing accessible names | `button-name` | critical | `aria-label` on qty, play, filter, gallery controls |
| RC4 | `<select>` / `<input>` without programmatic label | `select-name`, `label` | critical | `htmlFor`/`id` or `aria-label` + `sr-only` |
| RC5 | Muted / outline / opacity / badge ink below WCAG AA | `color-contrast` | serious | Targeted token + class fixes; preserve brand primaries |

## Route × failure inventory (I → J)

| Route | Viewport | Component | Axe rule | Severity | DOM / selector | Root cause | Required fix | Verification |
|-------|----------|-----------|----------|----------|----------------|------------|--------------|--------------|
| `/` | desktop | FloatingCartTab / Ms | label-content-name-mismatch | serious | floating bag / Material icons | RC1/RC2 | data-ms icons + name align | **PASS** axe |
| `/shop` | desktop | ShopCatalogyView | button-name / select-name | critical | filter remove; sort | RC3/RC4 | labeled in I/J | **PASS** axe |
| `/shop?sort=newest` | desktop | same | (smoke) | — | — | RC1–4 | shared | **PASS** live axe |
| `/categories` | desktop | listing shell | — | — | — | RC1 | shared | **PASS** live axe |
| `/categories/electronics` | desktop | CategoryElectronicsView | label-content-name-mismatch | serious | Scroll left/right; camera; mic | RC1 | data-ms Ms | **PASS** axe |
| `/products/sony-wh-1000xm5` | desktop | ProductDetailsDesignView | button-name; color-contrast | critical/serious | qty ±; play film; 4K Reel; Living Icon badge | RC3/RC5 | aria-labels; badge ink; reel opacity | **PASS** axe |
| `/cart` | desktop | CartDesignView | label; select-name | critical | District/Thana selects; postal input | RC4 | htmlFor/id | **PASS** axe |
| `/checkout` | desktop | CheckoutDesignView | label; select-name | critical | contact + address fields/selects | RC4 | htmlFor/id | **PASS** axe |
| `/help` | desktop | HelpCenterDesignView | color-contrast | serious | `.text-tertiary-fixed-dim` priority | RC5 | `text-on-surface-variant` | **PASS** axe |
| `/contact` | desktop | ContactDesignView | color-contrast | serious | outline-variant copy | RC5 | on-surface-variant (I/J) | **PASS** axe |
| `/deals` | desktop | DealsDesignView | select-name | critical | filter/sort selects | RC4 | aria-label + htmlFor | **PASS** live axe |
| `/login` | desktop | SignInDesignView | color-contrast | serious | terms/privacy muted | RC5 | solid on-surface (I/J) | **PASS** axe |
| `/about`, `/journal`, `/corporate`, `/account` | desktop | DesignView Ms / shell | label-content-name-mismatch | serious | Material icons in named controls | RC1/RC2 | data-ms | **PASS** axe |

## Grouping

1. **Icon ligature mismatch (RC1)** — all DesignView `Ms` helpers + `MaterialSymbol` + CMS `Ms`.  
2. **Form labeling (RC4)** — Cart delivery, Checkout contact/address, Deals filters/sort, Shop sort.  
3. **Unnamed icon buttons (RC3)** — PDP qty/play.  
4. **Contrast (RC5)** — outline tokens, help priority chip, PDP badge/reel, auth links.

## Rules

- No axe rules skipped or disabled.  
- No assertions weakened to force green.  
- DesignViews preserved; no generic component replacements.
