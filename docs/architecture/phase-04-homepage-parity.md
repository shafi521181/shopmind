# Phase 04 — Homepage Parity Report

**Date:** 2026-11-16  
**Stitch source:** `Design/01.Homepage.html` + `01.Homepage.png`  
**Canonical structure:** exactly **7** homepage sections (header/footer = shared shell)

## Stitch → canonical mapping

| Stitch bands (14) | Phase 04 treatment |
|-------------------|--------------------|
| Promo teaser | Covered by global AnnouncementBar (not a homepage section) |
| Hero slider | **01 Hero + AI search** (single editorial hero, not multi-grid noise) |
| Shop by category | **02 Shop by Category** |
| Flash sales + promo trio | **04 Deals** (merged; no fabricated countdowns/%) |
| Featured + trending + new arrivals grids | **03 Featured / Trending** (one tabbed collection) |
| AI recommended + AI smart shopping | **05 Personalized Discovery** (prompts + optional chat entry) |
| Brands strip / testimonials / journal | Removed from homepage (nav/footer/later pages) |
| Why shop with us | **06 Why Shop With ShopMind AI** (compact) |
| Final conversion | **07 Final Shopping CTA** |

## Preserved visual language

- Warm ivory page, editorial serif headline, violet AI accents
- Full-bleed rounded hero with scrim (Stitch-inspired)
- Category bento with featured span
- Soft product cards from shared commerce components

## Explicit non-claims

- No countdown timers
- No invented discount percentages
- No fabricated ratings/review counts
- Availability labeled unknown / confirms at checkout
- Fixture banner visible when `source: fixture`

## Data layer

- `src/data/fixtures/homepage.ts` — development fixtures only
- `src/services/homepage.ts` — typed access; API path reserved
- `NEXT_PUBLIC_USE_HOMEPAGE_FIXTURES` controls fixture usage

## QA checklist

1. `/` shows exactly 7 section headings in main
2. Hero search submits to `/search?q=`
3. 390 / 768 / 1280 / 1440 — no horizontal overflow
4. Keyboard: search, tabs, cards, CTAs focusable
5. Empty states when fixtures disabled
