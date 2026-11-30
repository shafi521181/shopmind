# GLOBAL-TYPOGRAPHY-2 — Final Report

**Status:** PARTIAL  
**Public launch:** NOT READY  
**Date:** 2026-11-26  
**Supersedes:** GLOBAL-TYPOGRAPHY-1 (Söhne BLOCKED)

---

## Verdict

Official **Switzer** (Fontshare / ITF FFL) is self-hosted and wired as the sole storefront Latin design font. Plus Jakarta Sans and Playfair Display are removed from active storefront typography. Browser evidence confirms `switzer` on body, headings, nav, shop, and product UI.

**PARTIAL** because Switzer does not include Bangla or a controlled BDT (`৳`) design face. OS font fallback currently paints those glyphs (no tofu observed), but that is not an approved unicode-range stack. Noto Sans Bengali fallback is proposed and **awaits explicit approval**.

---

## Font asset source and license

| Item | Detail |
|---|---|
| Source | https://www.fontshare.com/fonts/switzer |
| Download | Official API `https://api.fontshare.com/v2/fonts/download/switzer` |
| Designer | Indian Type Foundry (Jérémie Hornus) |
| License | ITF Free Font License (FFL) v2.0 — commercial website use + self-hosting permitted |
| Docs retained | `storefront/public/fonts/switzer/FFL.txt`, `WEB-README.md`, `SOURCE.txt` |
| Assets | `Switzer-Variable.woff2` (~43 KB, `wght` 100–900), `Switzer-VariableItalic.woff2` (~33 KB) |

No unofficial download sites. No Stripe CDN hotlinking.

---

## Previous fonts removed

| Removed | Was used for |
|---|---|
| Plus Jakarta Sans (`next/font/google`) | Body / UI / prices |
| Playfair Display (`next/font/google`) | Editorial / headlines |
| Hardcoded `font-['Playfair_Display']` / `font-['Plus_Jakarta_Sans']` | Order-track design view |
| `offline.html` Jakarta stack | PWA offline page |

**Preserved:** Material Symbols Outlined (icons only). Logo artwork unchanged. Admin panel typography untouched.

---

## Switzer configuration

`storefront/src/app/layout.tsx` — `next/font/local`:

- CSS variable: `--font-switzer`
- `display: "swap"`, `preload: true`
- Weights: variable `100 900` (roman + italic)

`globals.css` `@theme inline` maps all text families to Switzer:

`--font-primary`, `--font-sans`, `--font-heading`, `--font-display`, `--font-body`, `--font-label`, `--font-price`, `--font-mono`, `--font-serif`, plus Design `font-headline-*` / `font-body-*` / `font-label-*` / `font-price-display` utilities.

`tokens.css`: `--font-ui` / `--font-editorial` → `var(--font-switzer)`.

Base `button, input, select, textarea { font: inherit; }` — no `!important` universal overrides.

CMS: `safe-html` strips inline `style` (no font-family injection); article prose uses `font-body-md` / `typo-editorial`.

---

## Typography tokens (Stripe-inspired targets)

| Role | Clamp / size | Weight | Tracking / leading |
|---|---|---|---|
| Hero | `clamp(2.5rem, 5vw, 4.5rem)` (40→72) | 300 | -0.035em / 1.05 |
| H1 | `clamp(2.25rem, 4vw, 3.5rem)` (36→56) | 300 | -0.03em / 1.1 |
| H2 | `clamp(1.75rem, 3vw, 2.75rem)` | 400 token / base h2 300 | -0.025em / 1.15 |
| H3–H4 / product title | clamp scales | 400–500 | -0.02 → -0.015 |
| Price | `clamp(1.25rem, 2vw, 1.5rem)` | 600 | -0.02em; `tnum` on `.typo-price` / vault countdown |
| Body / nav / button / label / caption | 16/14 → 14/13/12 | 400–500 | as specified |

Card/nav layouts remain compact; not every component forced to desktop hero sizes.

---

## Files changed (primary)

- `storefront/public/fonts/switzer/*` (WOFF2 + license + SOURCE)
- `storefront/src/app/layout.tsx`
- `storefront/src/app/globals.css`
- `storefront/src/styles/tokens.css`
- `storefront/public/offline.html`
- `storefront/src/features/checkout/components/OrderTrackDesignView.tsx`
- `storefront/src/features/home/components/VaultCountdown.tsx`
- `docs/roadmap/global-typography-2-final-report.md` (this file)

---

## Pages verified (browser)

| Route | Result |
|---|---|
| `/` homepage (hero, categories, vault, footer) | `switzer` computed on body/h1/h2/nav |
| `/shop` | `switzer` on body/h1; ৳ prices visible |
| Mobile 390px homepage | `switzer`; no horizontal overflow |
| Vault product cards / Add to Bag | Layout intact; prices use Switzer stack |

Icons (Material Symbols) intact. No Jakarta/Playfair DOM references.

---

## Actual rendered font evidence

DevTools `Runtime.evaluate` (2026-11-26):

| Probe | Result |
|---|---|
| `document.fonts` | `switzer` loaded, style normal+italic, weight `100 900` |
| `body` computed | `switzer, "switzer Fallback", ui-sans-serif, system-ui, sans-serif` |
| `h1` / `h2` / nav | same family; h1 weight ~300 |
| Network | `/_next/static/media/*-s.p.woff2` self-hosted (~43 KB + ~33 KB); no Fontshare/Stripe font CDN |
| Legacy audit | no Plus Jakarta / Playfair in storefront source or homepage HTML |
| Dev-only | `__nextjs-Geist` appears from Next.js Dev Tools overlay — not storefront design CSS |

Screenshot: homepage hero + বাংলা toggle + ৳ prices rendered without tofu boxes.

---

## Bangla and BDT glyph coverage

| Glyph set | In Switzer design face? | Observed render |
|---|---|---|
| English Latin | Yes | Switzer |
| Digits / `$` `€` `£` | Yes (Latin/currency) | Switzer |
| Bangla (`বাংলা`) | **No** (Latin package; ~43 KB VF) | OS fallback paints; not approved design face |
| BDT `৳` (U+09F3) | **Not guaranteed in Switzer** | OS fallback paints; not controlled |

**Proposal (needs explicit approval before implement):** narrowly scoped `unicode-range` fallback to **Noto Sans Bengali** for Bengali block + `৳` only. Do not replace global Latin Switzer. Do not substitute a wrong currency symbol.

Until approved: PARTIAL — usable Latin migration, uncontrolled Bangla/BDT fallback.

---

## Tests and exit codes

| Check | Result |
|---|---|
| `npx vitest run src/services/homepage.test.ts` | **PASS** — 6/6, exit 0 |
| Focused `tsc --noEmit` | Pre-existing errors in `homepage-cms-map.ts` (unrelated to typography) |
| `npx next build` | Compile OK; **FAIL** typecheck on pre-existing `src/lib/fx.ts` BigInt ES target (`10n`) — unrelated to fonts |
| Browser font network | Self-hosted WOFF2 resolved |
| Legacy font grep | Clean of Jakarta/Playfair in storefront |

---

## Remaining blockers

1. **Bangla / BDT:** approve or reject Noto Sans Bengali unicode-range fallback.
2. Pre-existing storefront production build type errors (`fx.ts`, CMS map) — outside this checkpoint.
3. PUBLIC LAUNCH: NOT READY (product/process; typography alone does not clear launch).

---

## Acceptance checklist

1. Official Switzer assets loaded — **PASS**
2. Storefront Latin text uses Switzer — **PASS** (browser-verified)
3. Plus Jakarta / Playfair removed — **PASS**
4. Stripe-inspired hierarchy tokens — **PASS**
5. CMS inherits Switzer — **PASS** (tokens + style strip)
6. Responsive layouts functional — **PASS** (390 / desktop smoke)
7. No broken icons — **PASS**
8. No unresolved missing-glyph issues — **PARTIAL** (OS fallback for Bangla/৳)
9. No commerce regressions observed in smoke — **PASS** (read-only)
10. Browser rendering verified — **PASS**

### FINAL STATUS: **PARTIAL**
