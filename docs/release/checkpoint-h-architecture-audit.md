# Checkpoint H — Architecture Audit

**Date:** 2026-11-17  
**Repo:** `E:\laragon\www\ShopMind AI`  
**Git:** `master` with **no commits yet** (entire tree untracked). Do not treat prior chat reports as git history.

## Stack (verified)

| App | Path | Runtime |
|-----|------|---------|
| Storefront | `/storefront` | Next.js **15.5.29** App Router |
| Admin | `/admin` | Vite React + TypeScript |
| API | `/backend` | Laravel **12.72.0**, PHP **^8.2** |
| Design source | `/Design` | Immutable Stitch HTML/PNG (untouched) |
| Ops examples | `/infrastructure` | nginx, systemd, docker-compose, backup/deploy scripts |

## CMS / commerce boundary

- CMS owns editorial presentation (`PageRenderer`, SectionRegistry, snapshots, preview tokens, revalidate).
- Catalog, cart, checkout, inventory, payments, auth remain DOMAIN services.
- Checkpoint H editorial injects use optional published pages (`category-{slug}-editorial`, `product-{slug}-editorial`) via `CmsEditorialBand` — never replace filters/ATC/pricing.

## Release blockers identified before code changes

| ID | Blocker | Resolution in H |
|----|---------|-----------------|
| H-B1 | `next build` favicon invariant (`app/favicon.ico`) | Moved to `public/favicon.ico` + metadata `icons` |
| H-B2 | `next build` page-entry invariant for `/checkout` | Route group `(checkout)` renamed → `(checkout-shell)` (name collision with URL segment) |
| H-B3 | Category/PDP CMS editorial deferred from G | `CmsEditorialBand` wired |
| H-B4 | Journal body Design fixture dependency | `CmsArticleBody` + `sanitizeCmsHtml` for published bodies |
| H-B5 | Promo trio layout / seed items incomplete | Trio mosaic + seed `content.items` |
| H-B6 | Live payment / AI / search credentials | **Open** — production gate fail (documented, not invented) |

## Ports (local Laragon)

| Service | Typical |
|---------|---------|
| Storefront | `3000` |
| Laravel API | `8000` |
| Admin | `5174` |

## Constraint adherence

- Single-vendor only — no marketplace seller flows found in H scope.
- `/Design` not modified.
- No production deploy performed.
