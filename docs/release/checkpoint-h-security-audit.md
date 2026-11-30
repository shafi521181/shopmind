# Checkpoint H — Security Audit

**Method:** Re-verify Phase 29 controls + H CMS/XSS additions. Secrets are **not** printed in this report.

## Regression command

```text
cd backend
php artisan test --filter=Phase29SecurityHardeningTest
# EXIT=0 — 6 passed (17 assertions)
```

## Control matrix

| Area | Status | Notes |
|------|--------|-------|
| Authentication (Sanctum SPA) | Pass | CSRF cookie bootstrap documented in routes |
| Authorization / RBAC | Pass | Staff permissions; customer blocked from staff; support cannot bypass settings |
| Session handling | Pass | Revoke others/all routes behind auth |
| CSRF | Pass | Stateful SPA — do not disable |
| CORS | Pass | Allowlist storefront origin; evil origin denied in test |
| Input validation | Pass | Form requests → 422 envelope |
| Output sanitization (CMS HTML) | Pass (H) | `sanitizeCmsHtml` strips script/handlers/`javascript:` |
| SQL injection | Pass (framework) | Eloquent; no raw user SQL in reviewed paths |
| XSS | Pass (partial) | React escaping + CMS allowlist; full CSP not asserted |
| File upload | Pass | MIME allowlist + MIME-derived extension |
| Rate limiting | Pass | login/auth/otp/ai/webhooks |
| Preview tokens | Pass | Draft not public without token |
| Revalidation endpoint | Pass (wired) | Shared secret header `x-cms-revalidate-secret` |
| Webhooks | Pass | HMAC `hash_equals`; idempotent; invalid rejected |
| Secrets handling | Pass (convention) | `.env` untracked; no `NEXT_PUBLIC_*` secrets for keys |
| Audit logging | Pass | Staff audit events |
| Customer/order/payment isolation | Pass | Authz tests + PayloadSanitizer for finance |

## Dependency posture

- Storefront on **Next 15.5.29** (prior critical Next advisories mitigated).
- Residual transitive npm advisories (e.g. postcss via Next) remain **P1** — not claimed closed.
- Backend `composer audit` previously clean (Phase 29).

## Critical findings

**None newly opened in Checkpoint H.**

## Residual

- Pattern-based AI prompt injection (not model-immune).
- Fixture/live dual-path when integration mode ≠ live.
- Live provider secrets still required before internet payment/AI.
