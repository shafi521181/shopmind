# Phase 03 — Storefront Shell Visual Parity Report

**Date:** 2026-11-16  
**Sources:** `01.Homepage.html`, `Catalogy.html`, `04Product Details-2.html`, Cart/Account variants (rejected where conflicting)

## Canonical decisions

| Topic | Decision |
|-------|----------|
| Primary nav | Shop · Categories · New Arrivals · Best Sellers · Deals · Brands |
| Rejected nav | AI Studio set (Storefront / Collections / Catalog / AI Shopping Studio) |
| Brand | ShopMind + AI badge only — no Lumière entity |
| Announcement | Single CMS-ready bar (configurable `enabled` + message/link) |
| Locale / currency | EN / বাংলা toggle + BDT (৳) display utility |
| Footer | Shop / Help / Company groups — no duplicated promo trust strips |
| Cart / wishlist counts | Typed guest state defaults to **0** (not fake logged-in data) |
| AI launcher | Lazy-loaded drawer shell; OpenAI **not** connected |
| Search | Submits to `/search?q=` |

## Implemented surfaces

- Sticky header with desktop nav + search
- Mobile menu drawer + search overlay (Escape / focus / scroll lock)
- Announcement bar + locale/currency row
- Footer with policy links
- Breadcrumbs helper for nested placeholders
- Storefront loading + error boundaries
- Reduced checkout chrome (`/checkout`) without AI launcher

## Incomplete / deferred

- Full homepage merchandising (later phase)
- Live cart/wishlist API sync
- Auth session (Sign in remains guest CTA)
- Mega-menu category dropdown content from CMS
- Material icon font (text/SVG affordances used)
- Real delivery threshold enforcement (announcement copy is CMS content, not a promise engine)

## Responsive targets

Validate at **390 / 768 / 1280 / 1440**:

1. Mobile: hamburger + search icon; drawer focus moves to close
2. Tablet: search visible from `md`
3. Desktop (`xl`): full primary nav
4. Sticky header does not exceed `h-16` / `xl:h-20`
