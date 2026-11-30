# Checkpoint K — Logging & Monitoring

## Laravel

| Concern | Approach |
|---------|----------|
| Channel | `LOG_CHANNEL=stack`, prod `LOG_LEVEL=warning` |
| Health | `GET /api/v1/health`, `GET /api/v1/ready` (no host/driver leakage — Phase29) |
| Correlation | `X-Correlation-Id` exposed via CORS config |
| CMS revalidate failures | `cms.storefront_revalidate_failed` (no secret) |
| Payment webhooks | `PaymentWebhookEvent` statuses; invalid signatures fail closed |
| AI failures | Provider exceptions + rate limiter `ai` |
| Secret redaction | Never log `APP_KEY`, API keys, webhook secrets, PAN |

## Next.js

| Concern | Approach |
|---------|----------|
| Runtime | Process manager stdout/stderr → central log |
| Revalidate auth failures | 401/503 JSON (no secret echo) |

## Recommended alerts (prepared, not activated)

1. `/api/v1/ready` non-200  
2. Queue failed jobs count rising  
3. Payment webhook `signature_status=invalid` spike  
4. AI provider 5xx / timeout rate  
5. CMS publish success without revalidate ACK (optional metric)  
6. Disk / Redis / MySQL saturation  

## Retention

- Application logs: ≥ 30 days hot (operator policy)  
- DB backups: see backup doc (example 14 days)  
- Avoid logging full customer PII / payment payloads

## Gate status

**Prepared** (ops guides + health endpoints).  
**NOT TESTED** centralized APM/alerting in K. Related: `docs/ops/monitoring-guide.md`.
