# Phase 29 — Security Review

**Date:** 2026-11-16  
**Method:** Static review + Feature tests + `composer audit` / `npm audit`  
**STOP after Phase 29.**

## Verdict

Core authz, CSRF/CORS posture, payment webhook signing, media MIME validation, AI prompt-injection guard, and health non-leakage are **in place and tested**. Dependency risk on the storefront remains elevated for transitive packages (postcss/sharp/tinypool) even after Next patch. **Do not ship internet-facing storefront without confirming patched Next and reviewing residual npm advisories.**

## Checklist (20–34)

| # | Control | Status | Notes |
|---|---------|--------|-------|
| 20 | Authentication / sessions | **Pass** | Sanctum SPA stateful + CSRF; staff/customer middleware |
| 21 | Authorization bypass | **Pass** | RBAC default-deny; Phase29 + Governance tests (customer/support blocked) |
| 22 | CSRF & CORS | **Pass** | `statefulApi()`; CORS allowlist origins + `supports_credentials`; evil origin denied in test |
| 23 | Input validation | **Pass** | Form requests / validation JSON 422 envelope |
| 24 | SQL injection | **Pass (framework)** | Eloquent/query builder; no raw user SQL found in review sample |
| 25 | XSS prevention | **Pass (partial)** | React escaping; AI text sanitizers on storefront; CSP not fully asserted |
| 26 | File upload security | **Fixed → Pass** | MIME allowlist + size; extension now MIME-derived (was client original) |
| 27 | API rate limiting | **Pass** | `login`/`auth`/`otp`/`ai` + webhook `throttle:60,1` |
| 28 | Sensitive data exposure | **Pass** | Health omits drivers/hosts; finance PayloadSanitizer; API secrets shown once |
| 29 | Secret scanning | **Pass (sample)** | No `sk_live` / PEM / AKIA hits outside env; `.env` not committed by convention |
| 30 | Dependency vulns | **Fail / residual** | See below |
| 31 | Webhook signature | **Pass** | Sandbox HMAC + `hash_equals`; invalid signature rejected |
| 32 | Payment callback replay | **Pass** | Webhook event idempotency tested |
| 33 | Audit logging integrity | **Pass** | Staff actions write `audit_events`; readable under permission |
| 34 | AI prompt injection | **Pass (heuristic)** | `PromptInjectionGuard` patterns + sanitize; evaluation self-test |

## Dependency findings

### Backend (`composer audit`)
**No security vulnerability advisories found.**

### Storefront (`npm audit --omit=dev` after `next@15.5.29`)
| Package | Severity | Disposition |
|---------|----------|-------------|
| **next** (pre-fix `15.5.4`) | Critical (RCE/DoS family) | **Mitigated** → `15.5.29` |
| **postcss** (via next) | High / moderate | **Open** — fix wants Next 16 breaking upgrade |
| **sharp** | High | **Reduced** after `npm audit fix` — confirm on CI; may recur with next upgrades |
| **tinypool** (dev/vitest path) | Critical (RCE gadget) | **Open** — toolchain; avoid `audit fix --force` to Vitest 5 without QA |

Prod `npm audit --omit=dev` after patch: **2** findings (postcss via next) — Next critical RCE family cleared on `15.5.29`.

### Admin
`npm audit` failed previously with **ENOLOCK** (no package-lock) — **P2** process gap.

## Confirmed fixes this phase

1. **P0** Next.js upgraded `15.5.4` → `15.5.29`.
2. **P1** Catalog media filenames no longer trust client extensions.

## Residual risks (not claimed closed)

- Prompt-injection defenses are pattern-based, not model-immune.
- Public catalog still omits stock (reduces leakage; availability unknown by design).
- Fixture auth dual-path on storefront when integration mode ≠ live.
- Admin lockfile absence weakens reproducible vulnerability scanning.
