# 00 — Executive Design Audit

**Project:** ShopMind AI  
**Phase:** 00 — Design Discovery, Audit & Implementation Blueprint  
**Date:** 2026-11-16  
**Constraint compliance:** `/Design` not modified · no Next.js/Laravel/Admin scaffolding · findings based on inspected files only  

---

## Snapshot

| Metric | Value |
|--------|------:|
| Files inspected in `/Design` | **56** (28 HTML + 28 PNG) |
| Other local assets (CSS/JS/SVG/fonts) | **0** |
| Unique remote images referenced | **321** (`lh3.googleusercontent.com`) |
| Page families with strong coverage | **15 / 18** |
| Missing dedicated page designs | Corporate/Bulk; Password recovery; Privacy; Terms; standalone FAQ |
| Duplicate page variants | PDP A/B; Shop vs flagship catalog; AI mobile identical pair |
| Repo application code | **None** (Design-only root) |
| Development readiness | **Blueprint-ready**; blocked on brand/token decisions |

---

## Pages identified

Covered by exports: Homepage, Shop, Category, Brand, PDP (2), Cart, Checkout, Confirmation, Tracking, AI Assistant (desktop/mobile/floating), AI Search, Compare, Login, Register, Account, Wishlist, Support, Deals, Blog + Article, About, Contact, Returns policy.

---

## Missing pages

| Missing | Severity | Mitigation |
|---------|----------|------------|
| Corporate / Bulk Orders | P1 | Synthesize from Contact RFQ fields → `/corporate` |
| Password recovery / reset | P1 | Minimal Auth forms |
| Privacy Policy | P1 | Content + Policy layout |
| Terms of Service | P1 | Content + Policy layout |
| Standalone FAQ | P2 | Extract Support FAQ to `/help/faq` |
| Admin UI | P2 (later) | Custom admin — out of Design pack |

---

## Duplicate / conflicting variants

| Conflict | Files | Recommendation |
|----------|-------|----------------|
| PDP A vs B | `04. Product Details` vs `04Product Details-2` | Canonical **B** (qty + homepage-aligned nav) |
| Shop vs flagship catalog | `Catalogy` vs `flagship_brand_storefront_catalog` | Canonical **Catalogy** for `/shop`; fold brand hero into Brand |
| AI mobile duplicates | `Ai assantent` ≡ `AI Shopping Assistant Mobile` | One mobile implementation |
| Brand naming | ShopMind AI vs Lumière Atelier | ShopMind AI canonical |
| Fonts | Playfair/Jakarta vs Manrope/DM Serif | Decision required |
| Colors | MD3 Stitch map vs 11 approved tokens | Explicit mapping (see tokens doc) |

---

## High-priority UX issues

| ID | Issue | Class |
|----|-------|-------|
| U1 | Homepage over-sectioned (14 bands) slows first purchase path | P1 |
| U2 | Guest checkout mixed with “Lumière Club” framing | P0 |
| U3 | AI copy presents unverified product/analytic claims | P0 |
| U4 | Dead ends: Privacy/Terms/Forgot password | P0–P1 |
| U5 | Filter-heavy mobile commerce unproven (only AI mobile designed) | P1 |
| U6 | Background images with `data-alt` — weak SR semantics | P0 |
| U7 | Missing form error/success states across journeys | P0 |
| U8 | Nav label drift (Collections vs Best Sellers; AI studio nav) | P1 |

---

## Design inconsistencies

- Utility/header IA not identical on AI studio vs commerce.  
- Order confirmation/tracking introduce Be Vietnam Pro.  
- Filename numbering (`14` used twice; Contact trailing space; Catalogy typo).  
- Approved palette/fonts largely **not** what Stitch ships (near-misses only for ivory/violet).  
- Editorial “Atelier/Patron/VIP” voice conflicts with clear shopping UX.

---

## Asset risks

| Risk | Class |
|------|-------|
| 321 remote Google AIDA images — expiry/hotlink/rights | P0 |
| Tailwind + Google Fonts CDN — not production architecture | P1 |
| PNG screenshots are narrow crops — do not treat as desktop QA source | P2 |
| Zero local design asset pack | P0 for launch media |

---

## Recommended simplifications (summary)

1. Merge duplicate homepage product grids; collapse testimonials.  
2. One PDP, one Shop IA, one AI product with three surfaces.  
3. Strip dual-entity Lumière legal/club branding.  
4. Progressive-disclose specs and long editorial.  
5. Keep guest checkout, NL search, AI ATC — non-blocking.

Full table: `03-simplification-decisions.md`.

---

## Issue register (classified)

### P0 — Blocks implementation or critical task

- Brand entity decision (ShopMind vs Lumière as legal/club).  
- Token/font decision before system build.  
- PDP/Shop canonical choice.  
- No fake payment success; distinct COD payment vs delivery status.  
- Accessible image text alternatives.  
- Form error states for checkout/auth.  
- Remote image migration plan.  
- AI disclaimer / no invented facts.

### P1 — Major usability / a11y / consistency

- Homepage scroll reduction.  
- Mobile commerce nav + filters.  
- Password recovery UI.  
- Corporate entry route.  
- Privacy/Terms pages.  
- Contrast measurement post-token map.  
- Remove `user-scalable=no`.  
- Canonical nav labels.  
- Bangla font fallbacks.

### P2 — Moderate

- Testimonials placement.  
- Visual search failure UI.  
- Dense wishlist actions.  
- Support escalation feedback.  
- Standalone FAQ route.  
- PNG crop quality.

### P3 — Cosmetic

- Filename hygiene in docs only (never rename `/Design` sources).  
- Minor label polish (“Continue Curating”).

---

## Development readiness

| Area | Ready? |
|------|--------|
| Design inventory | Yes — `01` |
| Page mapping | Yes — `02` |
| Simplification decisions | Yes — `03` |
| Tokens + delta log | Yes — `04` |
| Component inventory | Yes — `05` |
| Journey audit | Yes — `06` |
| Responsive/a11y audit | Yes — `07` (static) |
| Brand/content audit | Yes — `08` |
| Frontend blueprint | Yes — `docs/architecture/frontend-implementation-blueprint.md` |
| Scaffold apps | **No — deferred** |
| Blockers before Phase 01 | Decisions D1–D5 in blueprint §9 |

**Verdict:** Phase 00 complete. Implementation can start after open decisions are approved. Storefront generation must not begin until Phase 01 is authorized.

---

## Deliverables index

1. `docs/design-audit/00-executive-audit.md` (this file)  
2. `docs/design-audit/01-design-inventory.md`  
3. `docs/design-audit/02-page-mapping.md`  
4. `docs/design-audit/03-simplification-decisions.md`  
5. `docs/design-audit/04-design-tokens.md`  
6. `docs/design-audit/05-component-inventory.md`  
7. `docs/design-audit/06-user-journeys.md`  
8. `docs/design-audit/07-responsive-accessibility.md`  
9. `docs/design-audit/08-brand-content-audit.md`  
10. `docs/architecture/frontend-implementation-blueprint.md`  
