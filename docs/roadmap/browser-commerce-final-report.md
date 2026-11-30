# BROWSER-COMMERCE — Isolated Commerce Browser E2E Acceptance

**Date:** 2026-11-24  
**Mode:** Phase 1 safety precheck → **mutating journeys not executed**  
**Constraints honored:** no `.env` edits; no shared MySQL mutations/migrations; no real provider calls; no deploy/commit  
**Public launch:** **NOT READY**

---

## Verdict: **BLOCKED**

A fully isolated disposable commerce database for Playwright **cannot be proven**. The live local API points at shared Laragon MySQL (`shopmind ai`). Per checkpoint rules, **no mutating browser commerce journeys were run**. Mocked provider flags are safely off, but that does **not** authorize shared-DB cart/checkout/order mutations. Full E2E PASS is **not** claimed.

---

## Phase 1 — Safety precheck

| Check | Result | Evidence |
| --- | --- | --- |
| Playwright target | Storefront `PLAYWRIGHT_BASE_URL` default `:3011` or `PLAYWRIGHT_REUSE=1` → existing `:3000` | `storefront/playwright.config.ts` |
| API used by storefront | `NEXT_PUBLIC_API_BASE_URL` → `http://127.0.0.1:8001/api/v1` (example / local) | `storefront/.env.example` + prior BROWSER-FINAL |
| Backend DB connection | `mysql` @ `127.0.0.1` database **`shopmind ai`** | Artisan config audit (name only; no secrets) |
| Isolated disposable DB (`shopmind_staging`) | **Not provisioned / not witnessed** | INFRA-DEPLOY-VERIFY: staging host **BLOCKED**; compose example only |
| Tests cannot reach shared MySQL | **FAIL** — any live cart/checkout/order would hit shared DB | Same |
| External pay/courier/AI/SMTP/social live calls | **Disabled** (defaults) | `payment/shipping/ai=sandbox`; `*_live_calls_authorized=false`; `mail_live=false` |
| Isolated test accounts / products / inventory for browser | **Not available** as disposable fixture pack wired to Playwright | No staging seed harness |
| PHPUnit `:memory:` sqlite | Isolated for **unit/feature** only — **not** Playwright browser path | `backend/phpunit.xml` |

**Gate decision:** Isolation **not proven** → **do not execute** Phase 2 mutating journeys. Report **BLOCKED** rather than using shared commerce records.

---

## Phase 2 — Journey matrix (not executed)

| # | Journey | Status | Notes |
|---:|---|---|---|
| 1 | Product discovery / search / autocomplete | **BLOCKED** | Would use shared catalog API |
| 2 | Category filters / sort / pagination | **BLOCKED** | Same |
| 3 | PDP variants / price / stock | **BLOCKED** | Shared inventory |
| 4 | Guest cart add/update/remove | **BLOCKED** | Mutates shared cart tables |
| 5 | Authenticated cart persistence | **BLOCKED** | Shared DB + Sanctum |
| 6 | Wishlist guest→account sync | **BLOCKED** | Mutating |
| 7 | Registration / login / logout | **BLOCKED** | Would create users on shared DB |
| 8 | Profile / addresses | **BLOCKED** | Mutating |
| 9 | Coupon apply/reject | **BLOCKED** | Checkout path |
| 10 | Loyalty earn/redeem | **BLOCKED** | Mutating |
| 11 | B2B tier pricing | **BLOCKED** | Needs isolated B2B fixtures |
| 12 | Checkout validation / shipping | **BLOCKED** | Shared DB |
| 13 | COD order placement | **BLOCKED** | Creates orders on shared DB |
| 14 | Mocked SSLCommerz/bKash browser lifecycle | **BLOCKED** | Needs disposable order + attempt rows |
| 15 | Order confirmation / history | **BLOCKED** | Depends on #13–14 |
| 16 | Inventory reservation consistency | **BLOCKED** | Shared stock |
| 17 | Abandoned-cart recovery links | **BLOCKED** | Shared carts + mail |
| 18 | Customer/staff RBAC negatives | **BLOCKED** | No isolated accounts |
| 19 | Admin ↔ Storefront session isolation | **BLOCKED** | Needs staging cookie domains |
| 20 | Mobile responsive commerce | **BLOCKED** | Same data risk |
| 21 | Loading / validation / error states | **BLOCKED** | Commerce-specific not run |
| 22 | Console / network failures | **BLOCKED** | Not run this checkpoint |
| 23 | No fixture catalog leakage (prod-mode) | **NOT_VERIFIED** here | Prior BROWSER-FINAL spot-check **PASS** on PLP only — not re-claimed as commerce E2E |

**Distinction:** Prior **BROWSER-FINAL** read-only shell (**PARTIAL**) ≠ this commerce E2E. Mocked HTTP PHPUnit (PAY/SHIP) ≠ browser SANDBOX/checkout acceptance.

---

## Phase 3 — Acceptance notes

| Item | Result |
| --- | --- |
| Reuse Playwright infrastructure | Available; **not used for mutating commerce** |
| Isolated disposable fixtures | **Missing** |
| Mock external providers | Flags off; still insufficient without DB isolation |
| Screenshots / traces (this checkpoint) | **None** — journeys not run |
| P0/P1 UI fixes | **None** — no failing commerce runs |
| Full E2E PASS claimed | **No** |
| Production readiness inferred | **No** |

### Playwright tests this checkpoint

| Suite | Result | Exit |
| --- | --- | --- |
| Mutating `browser-commerce` journeys | **Not run** | n/a |
| Focused commerce E2E filter | **Skipped by safety gate** | n/a |

---

## Bugs fixed

None — Phase 2 not entered.

---

## Screenshots / traces

| Location | Contents |
| --- | --- |
| This checkpoint | **Empty** (no commerce run) |
| Prior shell evidence only | `storefront/test-results/browser-final/` (BROWSER-FINAL; not commerce acceptance) |

---

## Remaining blockers (exact)

1. Provision **isolated** MySQL (e.g. `shopmind_staging` from `infrastructure/docker-compose.staging.example.yml`).  
2. Point staging/local API `DB_*` at that DB only — never `shopmind ai` shared commerce.  
3. Migrate + seed **disposable** catalog, customers, inventory, coupons, B2B tiers.  
4. Run storefront against that API (`NEXT_PUBLIC_API_*`); keep live provider authorize flags **false**.  
5. Add Playwright commerce specs that assert isolation env (fail closed if shared DSN detected).  
6. Then re-run **BROWSER-COMMERCE** Phase 2.

---

## Next recommended checkpoint

**Provision isolated staging/commerce DB + disposable seed** (ops follow `docs/ops/staging-deployment-checklist.md`), then **re-run BROWSER-COMMERCE**.  
Alternatively continue provider sandbox only after staging HTTPS (PAY/SHIP remain BLOCKED for real sandbox).

---

## Acceptance checklist

- [x] Safety precheck documented  
- [x] Mutating journeys blocked without isolation  
- [x] No shared MySQL mutations this checkpoint  
- [x] No real external provider calls  
- [ ] Isolated commerce browser PASS  
- [ ] Public launch  

**BROWSER-COMMERCE:** **BLOCKED** · **Public launch: NOT READY**

---

## STOP

BROWSER-COMMERCE complete. Do not start the next checkpoint unless requested.
