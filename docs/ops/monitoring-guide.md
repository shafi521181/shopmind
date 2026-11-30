# Monitoring Guide

## Synthetic checks (minimum)

| Check | Interval | Alert if |
|-------|----------|----------|
| `GET https://api…/api/v1/health` | 1m | non-200 or body missing `ok` |
| `GET https://api…/api/v1/ready` | 1m | database check failed |
| `GET https://www…/` | 5m | non-200 |
| `GET https://admin…/` | 5m | non-200 |
| TLS expiry | daily | < 14 days |

## Host metrics

- CPU / memory / disk on API, MySQL, Redis, storefront hosts  
- MySQL connections, slow query log  
- Redis memory + evictions  
- Nginx 5xx rate  
- Queue depth (`jobs` table or Redis queue length)  
- Failed jobs count  

## Application signals

| Signal | Source |
|--------|--------|
| Correlation ID | `X-Correlation-Id` on API responses |
| Audit trail | `audit_events` (staff actions) |
| Payment webhooks | `payment_webhook_events` uniqueness |
| AI usage / injection flags | AI usage logs + staff AI dashboard |
| Security events | Governance security event APIs |

## Logging policy

- `LOG_LEVEL=warning` in production  
- No card/CVV/OTP in logs (`PayloadSanitizer`)  
- Prefer structured JSON logs to a central sink (CloudWatch, ELK, Datadog — operator choice)

## Alert routing (suggested)

| Severity | Example | Route |
|----------|---------|-------|
| P0 | API down, DB down, payment webhook storm | Page on-call |
| P1 | Queue stalled > 15m, disk > 85% | Slack + ticket |
| P2 | Elevated 4xx validation, Meili down (fallback OK) | Next business day |

## Dashboards to create (post go-live)

1. Checkout success vs payment pending/failed  
2. Inventory reservation failures  
3. AI latency + token cost (when OpenAI enabled)  
4. Search p95 (when Meilisearch enabled)  

Core Web Vitals and Lighthouse are **not** gated in CI yet (Phase 29 P2).
