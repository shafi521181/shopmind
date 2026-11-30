# WISH-1 — Wishlist API & Storefront Integration

**Date:** 2026-11-22  
**Mode:** Complete existing wishlist (no redesign; no `.env` / shared MySQL / deploy / commit)  
**Verdict:** **PASS** (API + unit/feature tests on isolated fixtures)  
**Browser E2E:** **SKIPPED** (no isolated browser+DB harness this checkpoint)  
**Public launch:** **NOT READY**

---

## 1. Audit (pre-change)

| Layer | Finding |
| --- | --- |
| Schema | `wishlists` + `wishlist_items` already migrated (unique on wishlist/product/variant) |
| Models | Empty Eloquent shells — relationships added |
| API | **Missing** — no routes (ROADMAP-0) |
| Storefront | LocalStorage fixture wishlist; cards/PDP already call `useWishlist()` |

---

## 2. Implementation

### Backend (authenticated customer)

| Method | Path | Behavior |
| --- | --- | --- |
| GET | `/api/v1/wishlist` | List enriched items |
| GET | `/api/v1/wishlist/contains?product_id=` | Saved state |
| POST | `/api/v1/wishlist/items` | Add (published products only; idempotent) |
| DELETE | `/api/v1/wishlist/products/{productId}` | Remove by product |
| DELETE | `/api/v1/wishlist/items/{item}` | Remove by item (owner-scoped) |
| POST | `/api/v1/wishlist/sync` | Merge guest payload; dedupe; skip invalid/draft |

Middleware: `auth:sanctum` + `account.active` + `customer`. Staff **403**. Guests **401** (localStorage retained).

### Storefront

- `services/live/wishlist-api.ts` — live client  
- `WishlistProvider` — when checkout fixtures off, uses API if Sanctum session; else guest localStorage  
- Login (`SignInDesignView` + `AuthProvider`) — `syncGuestWishlistAfterLogin` then `shopmind:wishlist-refresh`  
- Product grid / PDP / header continue using existing `useWishlist()` (no design change)

Guests keep device storage. After login, guest items sync without duplicates; unpublished guest IDs skipped.

---

## 3. Files changed

| Area | Paths |
| --- | --- |
| Backend | `WishlistService.php`, `WishlistController.php`, `Wishlist.php`, `WishlistItem.php`, `routes/api.php`, `WishlistApiTest.php` |
| Storefront | `live/wishlist-api.ts`, `WishlistProvider.tsx`, `wishlist.ts`, `wishlist.test.ts`, `AuthProvider.tsx`, `SignInDesignView.tsx` |
| Docs | `docs/roadmap/wish-1-final-report.md` |

---

## 4. Tests

| Suite | Result | Exit |
| --- | --- | --- |
| `WishlistApiTest` | 5 passed (24 assertions) | **0** |
| Storefront `wishlist.test.ts` | 2 passed | **0** |

Coverage: guest 401; staff 403; add/list/contains/remove; dedupe; sync merge + skip invalid; cross-user delete blocked; guest local sync helpers.

---

## 5. Browser verification

**SKIPPED** — no isolated browser+DB fixtures authorized this checkpoint. Shared MySQL not mutated.

---

## 6. Remaining gaps

| Item | Class |
| --- | --- |
| Browser E2E wishlist add → login merge → header badge | **SKIPPED** |
| Multi-collection server API | Out of scope (flag stays local) |
| Public launch | **NOT READY** |

---

## STOP

WISH-1 complete. Wishlist API + storefront live wiring shipped under mocks/isolated tests. Public launch: **NOT READY**.
