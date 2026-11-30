# INFRA-DEPLOY-VERIFY — Staging Infrastructure & Deployment Readiness

**Date:** 2026-11-24  
**Mode:** Staging architecture + non-destructive config tests; **no** deploy; **no** `.env` edits; **no** shared MySQL mutations; **no** real provider calls; **no** commit  
**Baselines:** `infra-final-report.md`, `pay-sandbox-e2e-final-report.md`, `ship-sandbox-e2e-final-report.md`, `browser-final-acceptance-report.md`, `cred-0-provider-readiness.md`  
**Public launch:** **NOT READY**

---

## Verdict: **PARTIAL** (CODE_READY plan) · Staging host: **BLOCKED**

Staging architecture, isolation plan, callback URL templates, secrets/flag defaults, and operational checklist are **CODE_READY**. No staging environment was provisioned or witnessed — **STAGING_VERIFIED** and **PRODUCTION_VERIFIED** remain **false**.

---

## 1. Staging architecture readiness

| Tier | Plan | Classification |
| --- | --- | --- |
| Laravel API | php-fpm / proxy behind nginx TLS | **CODE_READY** (examples) |
| Next.js Storefront | `next start` behind nginx | **CODE_READY** |
| React Admin | Static Vite build behind nginx | **CODE_READY** |
| Domains | `api` / `www` / `admin` staging subdomains + TLS | **CONFIG_REQUIRED** |
| Isolated MySQL | `shopmind_staging` (compose example port 3307) | **CONFIG_REQUIRED** |
| Isolated Redis | Dedicated instance/password (compose 6380) | **CONFIG_REQUIRED** |
| Queue + scheduler | systemd examples; single leader | **CODE_READY** |
| Storage | public link + private/MinIO staging | **CONFIG_REQUIRED** |
| Health | `/up`, `/api/v1/health`, `/api/v1/ready` | **CODE_READY** |
| Staging host witnessed | — | **BLOCKED** |

Staff API: `GET /api/v1/staff/infra/staging-readiness` (`settings.manage`) — never auto-claims verification.

---

## 2. HTTPS / session / Redis findings

| Item | Finding |
| --- | --- |
| HTTPS | Local `APP_URL` typically HTTP; staging requires public TLS — **CONFIG_REQUIRED** / host **BLOCKED** |
| APP_URL ports | Sanctum/nginx examples **:8000**; browser acceptance used **:8001** — staging must pin **one** HTTPS origin |
| CORS | Credentials + explicit origins (no `*`) — **CODE_READY**; staging origins **CONFIG_REQUIRED** |
| CSRF / Sanctum | Stateful SPA path **CODE_READY** |
| Cookies | `http_only=true`, `same_site=lax`; staging needs `SESSION_SECURE_COOKIE=true` + domain — **CONFIG_REQUIRED** |
| Staff vs customer | Middleware isolation **CODE_READY**; cookie-domain isolation **NOT STAGING_VERIFIED** |
| Trusted proxies | Nginx `X-Forwarded-*` example; Laravel trustProxies must be locked — **CONFIG_REQUIRED** |
| Redis | Config supports Redis; staging isolation **CONFIG_REQUIRED**; not witnessed |

---

## 3. Database isolation plan

1. Use `infrastructure/docker-compose.staging.example.yml` volumes only (`shopmind_staging_*`).  
2. Bind MySQL to `127.0.0.1:3307` (or private network) — never shared Laragon commerce DB.  
3. `php artisan migrate --force` against staging DSN only.  
4. Seed disposable catalog / staff / customers / inventory — no real PII.  
5. Nightly backup → restore drill into a second disposable DB.  
6. **Forbidden:** `migrate:fresh` on shared/prod; cloning production orders into staging without scrub.

---

## 4. Provider callbacks & flags

HTTPS callback templates (register only after TLS):

- Payments: SSLCommerz IPN + success/fail/cancel; bKash callback  
- Shipping: Pathao / Steadfast webhooks  
- Meta CRM: hub verify + signature (later)

**Live authorization flags default OFF** (asserted in tests): payment, shipping, AI, tracking, mail. Do not enable until PAY/SHIP/MAIL sandbox evidence.

SMTP: staging From + SPF/DKIM/DMARC — **CONFIG_REQUIRED**; `MAIL_LIVE_SENDS_AUTHORIZED=false`.

---

## 5. Files changed

| Path | Role |
| --- | --- |
| `backend/app/Services/Infra/StagingDeployReadinessService.php` | Staging matrix + ops steps |
| `backend/app/Http/Controllers/Api/V1/Infra/InfraReadinessController.php` | `staging()` action |
| `backend/routes/api.php` | `GET /staff/infra/staging-readiness` |
| `backend/config/shopmind.php` | `staging_verified=false` + example paths |
| `backend/tests/.../InfraDeployVerifyTest.php` | Focused non-destructive tests |
| `infrastructure/docker-compose.staging.example.yml` | Isolated staging services |
| `docs/ops/staging-deployment-checklist.md` | Manual ops checklist |
| `infrastructure/README.md` | Pointers |
| `docs/roadmap/infra-deploy-verify-final-report.md` | This report |

**Not changed:** `.env`, shared MySQL, production hosts, live flags.

---

## 6. Tests

```text
php artisan test --filter="InfraDeployVerifyTest|InfraFinalReadinessTest"
```

| Suite | Result | Exit |
| --- | --- | --- |
| `InfraDeployVerifyTest` (4) | passed | 0 |
| `InfraFinalReadinessTest` (7) | passed | 0 |
| **Total** | **11 passed (145 assertions)** | **0** |

Coverage: no STAGING/PRODUCTION_VERIFIED claims; no secret leak; live flags off; CORS/session defaults; RBAC on staging readiness; example artifacts on disk.

---

## 7. Component classification summary

| Status | Components |
| --- | --- |
| **CODE_READY** | App process topology examples; queue/scheduler units; health endpoints; session middleware; backup/deploy script examples; live flags default-off; staging readiness API |
| **CONFIG_REQUIRED** | DNS/TLS; HTTPS URLs; trusted proxies; secure cookies; isolated MySQL/Redis; storage; SMTP DNS; provider panel URLs |
| **STAGING_VERIFIED** | **None** (never auto) |
| **PRODUCTION_VERIFIED** | **None** |
| **BLOCKED** | Witnessed staging host; real deploy; shared-DB usage |

---

## 8. Remaining infrastructure blockers

1. Provision staging DNS + TLS  
2. Stand up isolated MySQL/Redis (not shared commerce)  
3. Resolve API origin (:8000 vs :8001 → single HTTPS `APP_URL`)  
4. Lock trustProxies + `SESSION_SECURE_COOKIE`  
5. Workers + scheduler leader on staging  
6. Backup restore drill evidence  
7. External monitoring  
8. Provider sandbox E2E still BLOCKED (pay/ship)  

**INFRA-DEPLOY-VERIFY:** **PARTIAL** (plan CODE_READY) · Staging acceptance **BLOCKED** · **Public launch: NOT READY**

---

## STOP

INFRA-DEPLOY-VERIFY complete. Do not start the next checkpoint unless requested.
