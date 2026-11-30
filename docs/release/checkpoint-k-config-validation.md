# Checkpoint K — Configuration Validation

## Tool

`infrastructure/scripts/validate-production-config.php`

- Presence-only checks (never prints secret values)  
- Detects sandbox vs unsafe live payment flags  
- Detects fixture mode / missing `CMS_REVALIDATE_SECRET` under `--strict`  
- Detects `NEXT_PUBLIC_*` / `VITE_*` secret leakage patterns  
- Does not mutate configuration  

## Results (2026-11-17)

### Local scan (default)

```text
Command: php infrastructure/scripts/validate-production-config.php \
  --env-file=backend/.env --storefront-env=storefront/.env.local --admin-env=admin/.env
Exit: 0
RESULT: PASS (with 1 warnings) — APP_ENV not production
Payment/AI: sandbox OK
```

Evidence: `docs/release/_k-config-validation.txt`

### Strict production readiness (same local files)

```text
Command: … --strict
Exit: 1
RESULT: BLOCKED / FAIL (6 failures)
- NEXT_PUBLIC_INTEGRATION_MODE must be live
- NEXT_PUBLIC_USE_*_FIXTURES must be false
- CMS_REVALIDATE_SECRET missing on storefront
```

Evidence: `docs/release/_k-config-validation-strict.txt`

### CMS revalidation endpoint (local Next)

```text
POST http://127.0.0.1:3000/api/revalidate/cms  (no secret configured)
→ 503 {"ok":false,"error":"revalidate_not_configured"}
```

Unauthorized when secret set → 401 (code path verified by inspection).

## Interpretation

| Mode | Meaning |
|------|---------|
| Local PASS | Dev machine can boot with sandbox |
| Strict FAIL | Production cutover config **not** ready |

Do not treat local PASS as production GO.
