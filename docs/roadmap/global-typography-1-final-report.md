# GLOBAL-TYPOGRAPHY-1 — Final Report

**Status:** BLOCKED  
**Public launch:** NOT READY  
**Date:** 2026-11-26

## FONT ASSET REQUIRED

Licensed **Söhne** webfont files are **not present** in the repository.

- Searched: `storefront/**/*.{woff,woff2,ttf,otf}`, `**/fonts/**`, whole monorepo for `sohne|Söhne|Soehne|klim`
- Result: **0 font binaries**, **0 Söhne references**
- Constraint obeyed: no substitute font activated; no Stripe CDN hotlink; no unauthorized download

### Official licensing source

- Foundry product page: https://klim.co.nz/retail-fonts/soehne/
- Klim Type Foundry retail license (web / app formats)

### Required assets (minimum for next/font/local)

Prefer **Family Variable** purchase (supplies variable fonts):

| File (expected names may vary by Klim package) | Format | Role |
|---|---|---|
| `Sohne-BuchVF.woff2` / `soehne-var.woff2` (roman variable) | WOFF2 | Primary Latin UI (`wght` 200–900) |
| `Sohne-BuchItalicVF.woff2` (italic variable) | WOFF2 | Optional italic |

Or static WOFF2 set covering weights used by the scale:

- Leicht **300**, Buch **400**, Kräftig **500**, Halbfett **600** (+ italics if needed)

Suggested drop path (after purchase):

```
storefront/public/fonts/soehne/
  soehne-var.woff2
  soehne-var-italic.woff2   # optional
```

Then wire `next/font/local` → CSS var `--font-sohne` and remap all text tokens.

**Do not proceed with activation until these licensed files are added to the repo by the license holder.**

---

## Previous font families discovered

| Source | Family |
|---|---|
| `storefront/src/app/layout.tsx` | `Plus_Jakarta_Sans` → `--font-plus-jakarta` |
| `storefront/src/app/layout.tsx` | `Playfair_Display` → `--font-playfair` |
| `globals.css` / tokens | Headlines → Playfair + Noto Serif Bengali / Georgia |
| `globals.css` / tokens | Body/labels/price → Plus Jakarta + Noto Sans Bengali / Hind Siliguri |
| Hardcoded | `font-['Playfair_Display']` on order-track design views |
| Icons (preserve) | Material Symbols Outlined / Filled |

No local `public/fonts` directory exists today.

---

## Stripe typography findings (read-only)

Inspected https://stripe.com/ via DevTools/`Runtime.evaluate` (2026-11-26):

| Element | Computed `font-family` | Weight | Size / tracking notes |
|---|---|---|---|
| `body` | `sohne-var, "SF Pro Display", sans-serif` | 400 | 16px |
| `h1` | same | **300** | 40px, letter-spacing ≈ -0.02em |
| `nav a` | same | 400 | 16px |
| Document fonts | `sohne-var` loaded, axis weight `1–1000` | — | Variable |

Principles to apply once licensed assets exist: light display weights (≈300), restrained tracking on large type, single Latin family sitewide. **Do not copy Stripe branding/layout.**

Klim technical notes (from product page): variable axis `wght` 200–900; OpenType `tnum`, `ss01`, `ss02`, `calt`, `zero`, etc.; ~689 glyphs/style (Latin-focused grotesque).

---

## Prepared migration plan (blocked — not executed)

1. Place licensed WOFF2 under `storefront/public/fonts/soehne/`.
2. Add `next/font/local` in root layout → `--font-sohne`.
3. Remap in `@theme` / `globals.css` / `tokens.css`:
   - `--font-primary`, `--font-sans`, `--font-heading`, `--font-display`, `--font-body`, `--font-label`, `--font-price`, and customer-facing `--font-mono` text → `var(--font-sohne)`.
4. Point existing utilities (`font-headline-*`, `font-body-*`, `font-label-*`, `font-price-display`) at Söhne; keep utility **names**.
5. Remove `Playfair_Display` / `Plus_Jakarta_Sans` Google imports after remap.
6. Replace hardcoded `font-['Playfair_Display']` with token utilities.
7. Apply Stripe-inspired scale (hero 64–72 / weight 300 … labels 12–13 / weight 500) via CSS variables + `clamp`.
8. Preserve Material Symbols; preserve logo artwork.
9. CMS: inherit global font; strip unsafe `font-family` in rich-text render only (no shared DB mutate).
10. Visual QA at 1920→390; verify computed `font-family` contains Söhne.

---

## Bangla & BDT glyph coverage

- Söhne glyph count (~689/style) indicates **Latin grotesque**, not Bangla coverage.
- **৳** and Bangla text: **not assumed supported**.
- Per constraints: **no silent secondary design font**. After Latin Söhne ships, request explicit approval for a **script/glyph-specific fallback** (e.g. existing Noto Sans Bengali for Bangla only) before enabling.
- Until then: missing-glyph boxes must not ship.

---

## Files modified

| File | Change |
|---|---|
| `docs/roadmap/global-typography-1-final-report.md` | This report only |

No storefront typography code changes (activation blocked).

---

## Pages verified / browser evidence

- Stripe.com computed fonts: `sohne-var` confirmed loaded.
- ShopMind storefront font migration: **not applied** (no assets).
- Responsive screenshot matrix: N/A for ShopMind Söhne (blocked).

## Tests

Not run against a new font config (none activated).  
Audit-only commands: workspace glob/grep for font binaries and Söhne names → empty.

## Remaining blockers

1. **Purchase + commit licensed Söhne WOFF2** into `storefront/public/fonts/soehne/`.
2. Confirm which Klim SKU was purchased (variable family vs static styles).
3. Explicit decision on Bangla / ৳ fallback strategy.
4. After assets land: execute Phases 3–10 and re-verify computed fonts.

## Verdict

**BLOCKED** — FONT ASSET REQUIRED. Ready to implement the moment licensed Söhne files are provided; no substitute fonts introduced.
