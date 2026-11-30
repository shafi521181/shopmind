# STAGING-DB-2 — Docker Availability & Isolated Commerce Environment Activation

**Date:** 2026-11-24  
**Mode:** Docker preflight only → **STOP** (no install, no shared MySQL, no `.env` edits, no deploy/commit)  
**Baselines:** `staging-db-1-final-report.md`, `docs/ops/staging-deployment-checklist.md`, `docker-compose.staging.example.yml`  
**Public launch:** **NOT READY**

---

## Verdict: **BLOCKED**

Docker CLI / Docker Engine / Docker Desktop are **not installed** on this workstation. Phases 2–4 (compose up, migrate, seed, dedicated API `:8011`) were **not executed**. Isolation guard re-verification **PASS**. Shared database **`shopmind ai`** unchanged.

---

## Phase 1 — Docker preflight

| Check | Result |
| --- | --- |
| `docker` on PATH | **Missing** (`Get-Command docker` empty) |
| Docker Desktop exe | **Not found** at `C:\Program Files\Docker\Docker\…` |
| Docker Engine | **Unavailable** |
| Docker Compose | **Unavailable** |
| Port **3307** (staging MySQL) | **FREE** |
| Port **6380** (staging Redis) | **FREE** |
| Port **8011** (dedicated API) | **FREE** |
| Port **3306** (Laragon shared MySQL) | **IN USE** (Listen) — must not be used for isolation |
| Port **6379** | FREE (unused; staging must use **6380**) |
| Staging compose example | Present — not started |
| `.env.browser-commerce.example` | Present — real gitignored file **not** created/activated |
| Unauthorized Docker install | **Not performed** (requires explicit user approval) |

### Exact installation / startup blocker

1. **Docker Desktop for Windows is not installed** (no `docker.exe`, no Desktop binary under Program Files).  
2. Until Docker Desktop is installed **and** Engine is running, `docker compose -f infrastructure/docker-compose.staging.example.yml up -d` cannot succeed.  
3. Creating `shopmind_staging` on Laragon MySQL `:3306` remains **forbidden** (shared commerce DB).

### Manual setup instructions (user action required)

1. Download and install **Docker Desktop for Windows** from Docker’s official site (WSL2 backend recommended).  
2. Reboot if prompted; start Docker Desktop; wait until Engine status is **Running**.  
3. Open a new terminal and confirm:
   ```powershell
   docker version
   docker compose version
   ```
4. From repo root:
   ```powershell
   docker compose -f "infrastructure/docker-compose.staging.example.yml" up -d
   ```
5. Copy `backend/.env.browser-commerce.example` → `backend/.env.browser-commerce` (gitignored); set MySQL/Redis passwords to match compose; **do not edit `backend/.env`**.  
6. Start dedicated API on **8011** using only browser-commerce env vars (process env / dotenv file — never shared `.env`).  
7. `php artisan migrate --force` + `db:seed --class=BrowserCommerceDisposableSeeder` **only** on that API process.  
8. Confirm `GET http://127.0.0.1:8011/api/v1/testing/isolation-probe` → `isolated: true`.  
9. Then re-run **BROWSER-COMMERCE** with `PLAYWRIGHT_API_ORIGIN=http://127.0.0.1:8011` and `PLAYWRIGHT_EXPECT_ISOLATED=1`.

**STAGING-DB-2 stopped at Phase 1.** Phases 2–4 require Docker Engine + user-confirmed install.

---

## Phase 2–4 — Not executed

| Item | Status |
| --- | --- |
| Isolated MySQL `shopmind_staging` | **BLOCKED** |
| Dedicated Docker volume | **BLOCKED** |
| Isolated Redis `:6380` | **BLOCKED** |
| Dedicated API `:8011` | **BLOCKED** |
| Migrations / disposable seeder | **Not run** |
| Synthetic fixtures | **Not created** |

---

## Phase 5 — Focused acceptance (guard only)

| Suite | Result | Exit |
| --- | --- | --- |
| `CommerceIsolationTest` (5) | **passed** (22 assertions) | **0** |
| Playwright `browser-commerce-isolation.guard.spec.ts` (2) | **passed** | **0** |

| Check | Result |
| --- | --- |
| Shared API rejected by Playwright guard | **PASS** (fail-closed) |
| PHPUnit: shared name never isolated | **PASS** |
| PHPUnit: `shopmind_staging` can isolate when gates set | **PASS** (config mock) |
| Probe disabled by default / production blocked | **PASS** |
| Isolated Redis connectivity | **NOT_VERIFIED** (no container) |
| Isolated API health/probe | **NOT_VERIFIED** (no `:8011`) |
| Browser smoke vs isolated API | **Not run** |
| Full mutating commerce E2E | **Not run** |

### Shared database safety

| Metric | Value |
| --- | --- |
| Active DB name | `shopmind ai` |
| Products | 1 |
| Orders | 0 |
| Migrations/seeds this checkpoint | **None** against shared MySQL |

---

## Classification

| Component | Status |
| --- | --- |
| Docker availability | **BLOCKED** |
| Isolated MySQL | **BLOCKED** |
| Isolated Redis | **BLOCKED** |
| Dedicated API `:8011` | **BLOCKED** |
| Isolation guard (code + tests) | **PASS** |
| Overall STAGING-DB-2 | **BLOCKED** |

---

## Files changed

None beyond this report (no provision, no `.env`, no compose up).

**Report:** `docs/roadmap/staging-db-2-final-report.md`

---

## Next

1. User installs/starts Docker Desktop.  
2. Re-run **STAGING-DB-2** (or authorize compose up in a follow-up).  
3. After `isolated: true` on `:8011` → **BROWSER-COMMERCE**.

**Public launch: NOT READY**

---

## STOP

STAGING-DB-2 complete (blocked at Docker preflight). Do not start the next checkpoint unless requested.
