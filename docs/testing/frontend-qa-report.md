# Frontend QA Report — Phase 11

**Date:** 2026-11-16  
**Scope:** ShopMind AI customer storefront (18 approved page families)  
**Stitch:** Immutable `/Design` references + `docs/design-audit/*` simplification decisions  
**STOP:** Phase 11 complete — do not start later phases from this deliverable

---

## Executive verdict

Storefront consistency and accessibility defects found in audit were fixed without redesigning the approved visual identity. Automated TypeScript, ESLint, Vitest, production build, Playwright smoke, and axe serious/critical checks on key routes **pass**. Remaining gaps are mostly **backend/API dependencies** and residual medium/low polish — **no frontend release blockers** for fixture-backed demo/QA.

---

## Passed checks

| Check | Result |
|-------|--------|
| TypeScript (`npm run typecheck`) | Pass |
| ESLint (`npm run lint`) | Pass |
| Vitest (`npm run test`) | 43 tests pass |
| Production build (`npm run build`) | Pass — 40 routes; shared First Load JS ~102 kB |
| Playwright smoke (chromium + mobile 390px) | 32/32 pass |
| axe-core serious/critical (home, shop sorts, categories, brands, deals, journal) | Pass |
| Responsive smoke 390 / 768 / 1280 / 1440 | Pass (home) |
| Skip-to-content + `#main-content` | Pass |
| Nav sort links (`newest`, `best_selling`) | Pass |
| Footer critical links HTTP &lt; 400 | Pass |
| Cart empty + login validation surfaces | Pass |
| SEO `metadata` / `generateMetadata` on production pages | Present |
| Image `alt` on product/media cards | Present |
| Simplification: single primary nav IA, one ProductCard, no Lumière club framing | Honored |

---

## Failed checks (resolved in Phase 11)

| Finding | Severity | Resolution |
|---------|----------|------------|
| Nav `sort=new` / `sort=best` not in `ALLOWED_SORT` | Blocker | → `/shop?sort=newest` and `/shop?sort=best_selling` + catalog sort |
| Homepage ProductCard ATC/compare no-ops; local wishlist | Major | Wired to Commerce/Wishlist; catalog slug alignment |
| Unverified “express delivery” + “live systems” copy | Major | Softened to policy-backed / non-invented claims |
| No skip link | Major | Added on storefront + checkout shells |
| Mobile drawer always “Sign in” | Major | Auth-aware Account / Sign in |
| Checkout `Input` missing `error` a11y wiring | Major | Pass `error=` into Input/Select |
| No Playwright / axe | Major | `e2e/smoke.spec.ts`, `@playwright/test`, `@axe-core/playwright` |
| `text-[var(--text-*)]` compiled as **color** (broke primary button contrast) | Blocker (a11y) | Bulk → `text-[length:var(--text-*)]`; buttons use `text-[#ffffff]` |
| Promo orange text on light surfaces &lt; 4.5:1 | Serious | `promo-ink` token for text |
| Outline `#797587` on ivory ~4.23:1 | Serious | Outline darkened to `#5f5b6b` |
| BAG link label-in-name mismatch | Serious | Content name + `sr-only` count; decorative subtitle `aria-hidden` |

---

## Open issues (non-blocking)

| Issue | Notes |
|-------|-------|
| axe coverage is smoke-sample, not all 18 families | Extend KEY_ROUTES when deepening WCAG evidence |
| Moderate axe rules (color-contrast on decorative overlays, etc.) not asserted | Monitor manually on hero/scrim cards |
| Listing filter drawer UX on narrow screens | Works; dedicated polish pass optional |
| Homepage “Trending” tab is reversed featured fixtures | Honest fixture proxy until ranking API |
| `best_selling` uses badge/review merchandising proxy | Documented; replace with sales analytics API |
| Client bundle: large client islands (checkout, AI, listing) | Only floating AI is `dynamic()`; further split optional |
| `npm audit` reports transitive vulns in toolchain | Track separately from UX QA |

---

## Design deviations (approved / intentional)

| Topic | Decision |
|-------|----------|
| Flagship brand-storefront catalog | Not a separate Shop IA (simplification REMOVE) |
| Dual PDP / Lumière naming / Be Vietnam font | Removed per Phase 00–03 |
| Corporate RFQ | Dedicated `/corporate` (design gap fill) |
| Password recovery | Minimal UI without dedicated Stitch export |
| Announcement / trust copy | Softened vs Stitch marketing claims for truthfulness |
| Outline / promo-ink token tweaks | Contrast AA without changing overall palette identity |
| Typography utility form | `text-[length:var(--text-*)]` required for Tailwind v4 correctness |

---

## Missing backend dependencies

| Dependency | Impact |
|------------|--------|
| Laravel catalog / homepage APIs | Fixtures only (`NEXT_PUBLIC_USE_*_FIXTURES`) |
| Auth session / Sanctum | Fixture auth; checkout notes signed-in sync later |
| Live payments / order placement | Fixture checkout + tracking verification |
| Real AI search/assistant | Fixture adapters + disclaimers |
| CMS for journal/policies/deals | Versioned fixtures; publishing-ready shape |
| Shipping rate / free-shipping rules | No fabricated threshold promises |
| Sales analytics for true best-sellers | Merchandising sort proxy |

---

## Release blockers

**None for fixture-backed frontend QA / demo.**

Do **not** market as production commerce until catalog, auth, payments, and shipping APIs replace fixtures and marketing claims are CMS-verified.

---

## Fixes shipped (summary)

- Nav + listing sort alignment; query-aware `isNavActive`
- Homepage / related product card action parity
- Skip links; checkout loading/error boundaries
- Shared Select/Input on checkout + listing controls
- Contrast/token + Tailwind font-size utility correction
- Playwright smoke + axe on critical routes
- Scripts: `npm run test:e2e`, `npm run qa`

---

## Manual verification (concrete)

1. `cd storefront && npm run build && npm run start`
2. Open `http://127.0.0.1:3000` — Tab once → “Skip to content”
3. Primary nav → New Arrivals URL contains `sort=newest`; Best Sellers → `best_selling`
4. Homepage featured → Add to Bag updates bag count
5. `/checkout` empty bag → empty state; with bag → field errors use `aria-invalid`
6. `npm run test:e2e` — expect 32 passed (chromium + mobile)

---

## Verification (2026-11-16)

- `npm run typecheck` — pass  
- `npm run test` — 43 pass  
- `npm run lint` — pass  
- `npm run build` — pass  
- `npm run test:e2e` — 32 pass (chromium 16 + mobile 16)
