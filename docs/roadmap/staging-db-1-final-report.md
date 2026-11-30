# STAGING-DB-1 — Isolated Local Commerce Test Environment

**Date:** 2026-11-24  
**Mode:** Safety discovery + fail-closed guard + scaffolding; **no** `backend/.env` edits; **no** shared MySQL migrate/seed; **no** Docker provision (unavailable); **no** deploy/commit  
**Public launch:** **NOT READY**

---

## Verdict: **BLOCKED** (provisioning) · Isolation guard: **PASS**

Docker is **not installed / not on PATH** on this workstation. Preferred strategy (separate Docker MySQL volume for `shopmind_staging`) **cannot** be executed. Creating `shopmind_staging` on the shared Laragon MySQL server is **forbidden** without explicit authorization.  

**Fail-closed Playwright + API isolation guard is implemented and tested.** Mutating commerce E2E remains blocked until an isolated DB process is witnessed.

---

## Phase 1 — Safety discovery

| Item | Evidence |
| --- | --- |
| Shared DB | MySQL `127.0.0.1` / database **`shopmind ai`** |
| Queue / cache / session | `database` drivers on shared MySQL |
| Docker | **Unavailable** (`docker` not recognized) |
| MySQL CLI | **Unavailable** on PATH |
| Staging compose | `infrastructure/docker-compose.staging.example.yml` (example only) |
| PHPUnit isolation | `sqlite` `:memory:` — **not** usable for Playwright browser→API |
| Live provider flags | Payment/shipping/AI/mail authorize **false** (defaults) |

**Safest strategy (when Docker available):** Docker MySQL on `127.0.0.1:3307`, DB `shopmind_staging`, separate Redis `:6380`, API on `:8011` with `.env.browser-commerce` (gitignored) — **never** edit `backend/.env`.

---

## Phase 2 — Isolated environment (status)

| Deliverable | Status |
| --- | --- |
| Docker `shopmind_staging` volume | **BLOCKED** — Docker missing |
| Isolated Redis | **BLOCKED** — same |
| `backend/.env.browser-commerce.example` | **Prepared** (gitignored real file) |
| Disposable seeder scaffold | **Prepared** — refuses without isolation |
| Migrate/seed isolated DB | **Not run** |
| Fixtures (customers/staff/products/…) | **Not seeded** (no isolated DB) |

---

## Phase 3 — Fail-closed isolation guard (**PASS**)

### Server

- `CommerceIsolationService` — allowlist `shopmind_staging` / `shopmind_browser_commerce`; forbids `shopmind ai` and production env; requires live flags off + `COMMERCE_MUTATING_TESTS_AUTHORIZED`
- `GET /api/v1/testing/isolation-probe` — enabled only when `COMMERCE_ISOLATION_PROBE=true`; **404** when disabled; never returns credentials
- `BrowserCommerceDisposableSeeder` — `assertIsolatedForMutations()` before any seed

### Playwright

- `e2e/helpers/assertCommerceIsolation.ts` — calls **API** probe (frontend env cannot bypass)
- `e2e/browser-commerce-isolation.guard.spec.ts` — against current shared API expects **fail-closed** (`404` or `isolated=false`)

---

## Phase 4 — Verification

| Check | Result |
| --- | --- |
| Isolated DB connection | **BLOCKED** / not provisioned |
| Isolated cache/queue/session | **BLOCKED** / not provisioned |
| Migrations/seeders on isolated DB | **Not run** |
| Guard vs unsafe shared config | **PASS** (PHPUnit + Playwright) |
| Guard vs allowed staging name (config mock) | **PASS** (PHPUnit) |
| Shared MySQL modified | **No** — no migrate/seed/mutate against `shopmind ai` |
| Shared DB spot-check | Still `shopmind ai`; products/orders counts readable (no write) |
| Minimal mutating browser smoke | **Not run** (isolation unproven) |
| Full BROWSER-COMMERCE suite | **Not run** |

### Tests

| Suite | Result | Exit |
| --- | --- | --- |
| `CommerceIsolationTest` (5) | **passed** (22 assertions) | **0** |
| Playwright `browser-commerce-isolation.guard.spec.ts` (chromium, 2) | **passed** | **0** |

Live API `:8001` returned **404** for probe (process may predate route, or probe disabled) — guard correctly treats as **not isolated**.

---

## Files changed

| Path | Role |
| --- | --- |
| `backend/app/Services/Testing/CommerceIsolationService.php` | Isolation diagnose / assert |
| `backend/app/Http/Controllers/Api/V1/Testing/IsolationProbeController.php` | Probe endpoint |
| `backend/routes/api.php` | Route registration |
| `backend/config/shopmind.php` | `commerce_isolation` config |
| `backend/database/seeders/BrowserCommerceDisposableSeeder.php` | Fail-closed seeder |
| `backend/tests/.../CommerceIsolationTest.php` | Focused tests |
| `backend/.env.browser-commerce.example` | Isolated process env template |
| `backend/.gitignore` | Ignore `.env.browser-commerce` / `.env.staging` |
| `storefront/e2e/helpers/assertCommerceIsolation.ts` | Playwright guard helper |
| `storefront/e2e/browser-commerce-isolation.guard.spec.ts` | Guard specs |
| `infrastructure/README.md` | Pointer |
| `docs/roadmap/staging-db-1-final-report.md` | This report |

**Not changed:** `backend/.env`, shared MySQL schema/data, live authorize flags.

---

## Exact ops steps when Docker becomes available

1. Install Docker Desktop; `docker compose -f infrastructure/docker-compose.staging.example.yml up -d`  
2. Copy `backend/.env.browser-commerce.example` → `backend/.env.browser-commerce` (gitignored); set passwords  
3. Start API **without** editing `.env`: load browser-commerce env into process → `php artisan serve --port=8011`  
4. `php artisan migrate --force` + `db:seed --class=BrowserCommerceDisposableSeeder` **only** on that process  
5. Point Playwright `PLAYWRIGHT_API_ORIGIN=http://127.0.0.1:8011` and `PLAYWRIGHT_EXPECT_ISOLATED=1`  
6. Confirm probe `isolated=true` → then re-run **BROWSER-COMMERCE**

---

## Acceptance checklist

- [ ] Isolated database verified  
- [ ] Disposable fixtures available  
- [x] Shared DB inaccessible to mutating tests (guard fail-closed)  
- [x] Playwright isolation guard PASS (against unsafe API)  
- [x] No real provider calls  
- [x] No shared commerce data modified  
- [ ] Ready to rerun BROWSER-COMMERCE **only after** Docker isolation witnessed  

**STAGING-DB-1:** provisioning **BLOCKED** · guard **PASS** · **Next: BROWSER-COMMERCE** (after Docker isolation) · **Public launch: NOT READY**

---

## STOP

STAGING-DB-1 complete. Do not start the next checkpoint unless requested.
