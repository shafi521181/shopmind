# Checkpoint J — Keyboard / Manual Accessibility QA

**Date:** 2026-11-17  
**Method:** Playwright keyboard spot-checks on production `next start :3011` + smoke assertions.  
**Screen reader (NVDA/VoiceOver/JAWS):** **NOT EXECUTED** — do not claim SR verification.

## Checks performed

| Check | Evidence | Result |
|-------|----------|--------|
| Skip link first Tab on `/` | Focus → `a[href="#main-content"]` “Skip to content” | **PASS** |
| Smoke: skip link targets main | `e2e/smoke.spec.ts` | **PASS** |
| Cart delivery controls labeled | `label[for]` for district/thana/postal | **PASS** |
| Checkout contact/address labeled | `label[for]` for name/mobile/email/division/district | **PASS** |
| Deals filters/sort named | `aria-label` on all catalog selects | **PASS** |
| Axe serious/critical (13 routes) | `accessibility.spec.ts` workers=1 | **PASS** |
| Axe smoke extras (`/deals`, `/brands`, sorts) | `smoke.spec.ts` | **PASS** |
| Tab through shop @ 390px | 12× Tab reaches interactive control | **PASS** (focus lands on button) |
| Visible focus ring styling | Spot-check computed outline | Mixed (`outline: none` with possible ring utility — not a full visual audit) |
| Dialog focus trap / Escape | Not exhaustively retested in J | **NOT TESTED** (CartDrawer `inert` retained from I) |
| Zoom / text scaling 200% | Not run in J | **NOT TESTED** |
| `prefers-reduced-motion` | Not run in J | **NOT TESTED** |
| Full screen-reader pass | Not run | **NOT TESTED** |

## Honest limits

Automated axe + targeted keyboard/label checks are necessary but not sufficient for full WCAG conformance claims. Production GO still blocked by credentials regardless.
