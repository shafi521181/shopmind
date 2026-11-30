# ACCOUNT-FINAL — Customer Account & Guest Wishlist Completion

**Date:** 2026-11-23  
**Depends on:** WISH-1, CAT-CLEAN-1, ROADMAP-2 (#4/#6)  
**Constraints:** No `.env` · No shared MySQL mutations · No payments · No Design edits · No deploy/commit  

---

## 1. Verdict

| Field | Value |
| --- | --- |
| Status | **PASS** (API + focused tests) |
| Browser / Sanctum session acceptance | **UNVERIFIED** |
| Public launch | **NOT READY** |

---

## 2. Account functionality completed

| Area | Before | After |
| --- | --- | --- |
| Profile | localStorage fixture only | Live `GET/PATCH /me/account` + `LiveProfileForm` |
| Addresses | localStorage fixture only | Live `/me/addresses` CRUD + `LiveAddressesManager` (owner-scoped) |
| Notifications | localStorage prefs | Live `/me/crm/consents` via `LiveNotificationsForm` |
| Orders / returns / dashboard | Already live (`LiveAccount*`) | Unchanged |
| Account privacy | `robots: noindex` + `RequireAuth` | Preserved |
| Fixture mode | — | Fixture forms still available when checkout fixtures on |

Staff cannot call customer `/me/account` or `/me/addresses` (`customer` middleware). Cross-user address delete → 404.

---

## 3. Guest wishlist hydration fix

| Issue | Fix |
| --- | --- |
| Guest UI enriched from `fixtureProducts` | `hydrateGuestWishlistSnapshot()` uses live catalog by id; missing/unpublished → unavailable (no fake prices) |
| Dual sync (Auth login + WishlistProvider) | `syncGuestWishlistAfterLogin` single-flight lock; provider shares same helper |
| Duplicate guest merge requests | Concurrent callers await one promise; guest cleared once after success |
| Invalid guest product ids | Backend sync already skips; storefront filters non-numeric / failed hydrates as unavailable |
| Guest pre-auth behavior | Device localStorage retained until successful authenticated sync |

Authenticated wishlist remains API-authoritative (`liveGetWishlist` / add / remove). Cart/checkout/payment untouched.

---

## 4. Files changed

**Backend:** `CustomerCrmController.php` (self-service account/addresses), `routes/api.php`, `CustomerAccountSelfServiceTest.php`

**Storefront:** `live/account-api.ts` (+ test), `wishlist.ts`, `WishlistProvider.tsx`, `wishlist-hydrate.test.ts`, `wishlist.test.ts`, `LiveProfileForm.tsx`, `LiveAddressesManager.tsx`, `LiveNotificationsForm.tsx`, account profile/addresses/notifications pages, component index

**Docs:** `docs/roadmap/account-final-report.md`

---

## 5. Tests

| Suite | Result | Exit |
| --- | --- | --- |
| `CustomerAccountSelfServiceTest` | 4 passed (18 assertions) | **0** |
| `WishlistApiTest` | 5 passed (24 assertions) | **0** |
| Storefront wishlist + account-api | 3 files / 7 passed | **0** |

---

## 6. Remaining browser / auth blockers

| Item | Status |
| --- | --- |
| Browser E2E: login → guest wishlist merge → header badge | **NOT RUN / UNVERIFIED** |
| Production Sanctum cookie / CSRF / session-clock isolation | **UNVERIFIED** (config unchanged by design) |
| Full account browser matrix (profile/address/orders) | **NOT RUN** |
| Live payment / courier / AI | Still open (outside ACCOUNT-FINAL) |

---

## 7. Acceptance

| Criterion | Result |
| --- | --- |
| Account flows use authoritative APIs (live mode) | PASS |
| Guest wishlist hydrates safely after login | PASS (unit + API) |
| No duplicate / cross-account wishlist entries | PASS (API + single-flight) |
| Account data private / noindex | PASS |
| Cart/checkout/payment unchanged | PASS |
| Browser auth acceptance | **UNVERIFIED** |

**ACCOUNT-FINAL: PASS**  
**Public launch: NOT READY**
