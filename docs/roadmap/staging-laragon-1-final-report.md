# STAGING-LARAGON-1 — Isolated Commerce Testing Environment Without Docker

**Date:** 2026-11-24  
**Mode:** Preflight + configuration scaffolding; **SQL / migrate / seed NOT executed** (approval gate)  
**Constraints:** No `backend/.env` edits; no shared MySQL mutations; no Docker; no deploy/commit  
**Public launch:** **NOT READY**  
**Next checkpoint:** **STAGING-LARAGON-2** (authorized DB provisioning + browser commerce activation)

---

## Verdict: **PARTIAL** (design + configs ready) · DB provisioning: **BLOCKED** (awaiting approval)

Laragon MySQL 8.4.3 is available. Shared DB remains **`shopmind ai`**. `shopmind_staging` and staging user **do not exist**. Configs, Artisan loader, Playwright commerce config, and exact SQL are prepared. **Stopped at approval gate — no CREATE DATABASE / USER / migrate / seed.**

---

## 1. Laragon environment findings

| Item | Result |
| --- | --- |
| MySQL | Laragon `mysql-8.4.3-winx64` @ `127.0.0.1:3306` (IN USE) |
| Version | **8.4.3** |
| Shared DB name | **`shopmind ai`** |
| Shared host/port | `127.0.0.1` / `3306` (password not exposed) |
| Shared products / orders | **1** / **0** (read-only spot-check) |
| `shopmind_staging` schema | **Absent** |
| Staging MySQL user | **Absent** |
| Port **8011** (API) | **FREE** |
| Port **3011** (Storefront) | **FREE** |
| Port **8001** / **3000** | IN USE (dev — preserve) |
| Redis | **Unavailable** locally → plan file/database drivers on staging DB |
| PHP | 8.3.30 |

---

## 2. Proposed database / user isolation

| Resource | Design |
| --- | --- |
| Database | `shopmind_staging` (utf8mb4) on **same** Laragon server `:3306` |
| App user | `shopmind_staging_app`@`127.0.0.1` |
| Grants | **ONLY** `shopmind_staging.*` (no privileges on `` `shopmind ai` ``) |
| Dev credentials | **Not reused** |
| Redis | Not required — `QUEUE/CACHE/SESSION` → `database` on staging DB + `CACHE_PREFIX=bc_` |

---

## 3. Exact SQL awaiting approval

File: `docs/ops/staging-laragon-sql-awaiting-approval.sql`

```sql
CREATE DATABASE IF NOT EXISTS `shopmind_staging`
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'shopmind_staging_app'@'127.0.0.1'
  IDENTIFIED BY 'CHANGE_ME_STAGING_PASSWORD';

GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, DROP, INDEX, ALTER,
      REFERENCES, CREATE TEMPORARY TABLES, LOCK TABLES, EXECUTE
  ON `shopmind_staging`.*
  TO 'shopmind_staging_app'@'127.0.0.1';

FLUSH PRIVILEGES;
```

**Replace `CHANGE_ME_STAGING_PASSWORD` before execution. Do not commit the real password.**

**APPROVAL GATE:** Reply authorizing **STAGING-LARAGON-2** (or explicit “execute staging SQL”) before any CREATE / GRANT / migrate / seed.

---

## 4. Laravel API isolation configuration

| Item | Plan |
| --- | --- |
| Env file | `backend/.env.browser-commerce` (from example; **gitignored**) |
| Never edit | `backend/.env` |
| Loader | `backend/artisan-browser-commerce` → `loadEnvironmentFrom('.env.browser-commerce')` before commands |
| Serve | `backend/scripts/serve-browser-commerce.ps1` → `:8011` |
| DB | `shopmind_staging` + `shopmind_staging_app` |
| APP_ENV | `browser_commerce` |
| Isolation gates | `COMMERCE_ISOLATION_PROBE=true`, `COMMERCE_MUTATING_TESTS_AUTHORIZED=true` |
| Providers | All live authorize flags **false**; `PAYMENT/SHIPPING/AI=sandbox`; `MAIL_MAILER=log` |
| Queue/cache/session | `database` on staging DB (no shared Redis) |
| Laravel env loading | Confirmed: `Application::loadEnvironmentFrom()` sets file used by `LoadEnvironmentVariables` |

API **not started** this checkpoint (DB not provisioned).

---

## 5. Storefront / Playwright isolation

| Item | Plan |
| --- | --- |
| Storefront | `:3011` via `storefront/scripts/serve-browser-commerce.ps1` → API `:8011` only |
| Preserve | Dev Storefront `:3000` |
| Env example | `storefront/.env.browser-commerce.example` |
| Playwright | `playwright.commerce.config.ts` — **refuses** `:8000`/`:8001`; requires `:8011` |
| Guard helper | `assertCommerceIsolation` refuses shared API origins |
| Smoke | `e2e/browser-commerce-smoke.spec.ts` — skips unless probe `isolated:true` |

---

## 6. Files created / modified

| Path | Action |
| --- | --- |
| `backend/.env.browser-commerce.example` | Updated for Laragon `:3306` + DB drivers |
| `backend/artisan-browser-commerce` | **New** env-isolated Artisan entry |
| `backend/scripts/serve-browser-commerce.ps1` | **New** |
| `docs/ops/staging-laragon-sql-awaiting-approval.sql` | **New** |
| `storefront/.env.browser-commerce.example` | **New** |
| `storefront/scripts/serve-browser-commerce.ps1` | **New** |
| `storefront/playwright.commerce.config.ts` | **New** |
| `storefront/e2e/browser-commerce-smoke.spec.ts` | **New** |
| `storefront/e2e/helpers/assertCommerceIsolation.ts` | Hard-refuse `:8000`/`:8001` |
| `storefront/e2e/browser-commerce-isolation.guard.spec.ts` | Connection-fail → fail-closed / skip |
| `docs/roadmap/staging-laragon-1-final-report.md` | This report |

**Not created:** live `.env.browser-commerce` with secrets (await password + `key:generate` in LARAGON-2).  
**Not run:** SQL, migrate, seed, API `:8011`, Storefront `:3011`.

---

## 7. Tests and exit codes

| Suite | Result | Exit |
| --- | --- | --- |
| `CommerceIsolationTest` (5) | **passed** (22 assertions) | **0** |
| `npx playwright test --config=playwright.commerce.config.ts` | **1 skipped** (no `:8011` isolation yet) | **0** |

Full mutating commerce E2E: **not run**.

---

## 8. Shared database safety evidence

| Check | Result |
| --- | --- |
| DB name | Still `shopmind ai` |
| Products / orders | 1 / 0 |
| CREATE / GRANT / migrate / seed on shared | **None** |
| Dev API `:8001` / Storefront `:3000` | Untouched |

---

## 9. Remaining blockers

1. **Explicit approval** to run staging SQL (create DB + restricted user).  
2. Create gitignored `.env.browser-commerce` + `php artisan-browser-commerce key:generate`.  
3. Migrate + `BrowserCommerceDisposableSeeder` on verified staging only.  
4. Start API `:8011` + Storefront `:3011`; probe `isolated:true`.  
5. Then **BROWSER-COMMERCE** / STAGING-LARAGON-2 activation.

---

## 10. PASS / PARTIAL / BLOCKED

| Scope | Status |
| --- | --- |
| Preflight + design + configs | **PASS** |
| Isolation guard unit tests | **PASS** |
| DB/user provisioning | **BLOCKED** (approval gate) |
| Isolated API / smoke | **BLOCKED** / skipped until LARAGON-2 |
| **Overall** | **PARTIAL** |

**Next:** **STAGING-LARAGON-2 — Authorized Database Provisioning & Browser Commerce Activation**  
**Public launch: NOT READY**

---

## STOP — APPROVAL GATE

No database was created. No migrations or seeds were executed.  
Await explicit authorization before running `docs/ops/staging-laragon-sql-awaiting-approval.sql`.
