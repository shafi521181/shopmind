# Phase 02 — Design Parity Report

**Date:** 2026-11-16  
**Scope:** Storefront design tokens + reusable UI / commerce / AI components  
**Sources:** Phase 00 audits + Stitch HTML (`01.Homepage`, `Catalogy`, `04Product Details-2`, Cart, Checkout cues, AI Assistant, Comparison, Account)

## Source mapping (shared components)

| Component family | Primary Stitch sources |
|------------------|------------------------|
| Buttons / pills / badges | Homepage, Catalogy, PDP B, Cart, AI Assistant |
| Search / inputs | Homepage header, Account, Checkout patterns |
| Product card | Homepage grids, Catalogy, Wishlist, AI recs |
| Price / availability / ATC | PDP B, Cart |
| Quantity | PDP B, Cart |
| Breadcrumb | Category, Brand, PDP |
| Category card / bento | Homepage category section |
| Order summary | Cart, Checkout |
| AI entry / floating / chat | Homepage, AI Assistant, floating concierge, mobile AI |
| Compare AI summary | Product Comparison |

## Token decisions

| Topic | Resolution |
|-------|------------|
| Colors | Approved ShopMind palette implemented; Stitch surface ladder retained for neutrals |
| Primary violet | Stitch `#3E05C3` **mapped** → approved `#5634D9` (flagged) |
| Promo orange | Stitch `#FD761A` **mapped** → approved `#F97316` |
| Error | Stitch `#BA1A1A` **mapped** → approved `#C83B3B` |
| Typography families | Approved Manrope + DM Serif (not Playfair/Jakarta) |
| Type scale / spacing / radius / soft shadows | Retained from Stitch |
| Lumière branding | Not used in components |

### Unresolved / deferred conflicts

- Full MD3 token explosion not ported — only mapped essentials.
- Material Symbols font not bundled; gallery uses text/SVG affordances.
- Premium photography not migrated (local SVG placeholders only).
- Exact Stitch card shadow/blur micro-variants may differ ±1–2px.

## Incomplete visual parity (expected)

- No full page layouts yet (Homepage/Shop/PDP shells deferred).
- No live Stitch remote images.
- AI glow on assistant launcher is restrained (`--shadow-ai`) — not decorative blobs.
- Admin not in scope.

## Gallery

- Dev route: `/dev/components` (returns `404` when `NODE_ENV=production`)
- Shows variants, disabled/loading/error/empty, AI states, commerce samples

## Responsive targets

Components use fluid grids, `min-h-11` touch targets on controls, container padding `margin-sm` → `margin`, and max width `1440px`. Verify manually at 390 / 768 / 1280 / 1440 in the gallery.

## Verification (Phase 02)

| Check | Result |
|-------|--------|
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| `npm run test` | Pass (2 tests) |
| `npm run build` | Pass |
| OpenAI connected | **No** (UI states only) |
| Live API commerce data | **No** |
| `/Design` modified | **No** |
