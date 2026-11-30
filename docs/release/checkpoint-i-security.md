# Checkpoint I — Security Regression

## Command

```text
cd backend
php artisan test --filter=Phase29SecurityHardeningTest
# EXIT=0 — 6 passed (17 assertions)
```

## Controls re-verified

Unauthenticated staff rejected; customer≠staff; support RBAC; health non-leakage; CORS allowlist; AI prompt-injection guard.

## H→I additions retained

CMS HTML sanitizer (`sanitizeCmsHtml`); cart drawer focus trapping via `inert` when closed.

## Secrets

No secret values printed. Env inventory: backend `.env` present; **payment provider keys absent**; AI provider keys absent on backend; revalidate secret keys not present in counted env names.

## Gate

**PASS** for implemented controls. Live provider secret readiness is a separate production-configuration gate (**BLOCKED**).
