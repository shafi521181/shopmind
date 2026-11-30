# Incident Response Guide

## Severity

| Level | Definition | Example |
|-------|------------|---------|
| SEV-1 | Full outage or data integrity risk | Checkout placing duplicate paid orders; DB down |
| SEV-2 | Major feature impaired | Payments webhooks failing; admin login broken |
| SEV-3 | Degraded / workaround exists | Meilisearch down; AI unavailable |
| SEV-4 | Minor | Cosmetic admin UI |

## Roles

- **Incident commander** — decides freeze/rollback  
- **Comms** — status updates to stakeholders  
- **Tech lead** — mitigation  

## First 15 minutes

1. Declare severity in ops channel.  
2. Check `/health` + `/ready`, Nginx 5xx, queue, MySQL.  
3. Enable maintenance mode if writes are unsafe: `php artisan down`.  
4. Capture correlation IDs from failing requests.  
5. **Do not** replay payment webhooks blindly; check idempotency keys first.

## Payment incidents

1. Set `PAYMENT_PROVIDER=sandbox` or disable initiate routes via maintenance if needed.  
2. Reconcile `payment_attempts` vs provider dashboard.  
3. Never mark orders `paid` from the browser or unverified admin override without dual control.  
4. Preserve webhook raw payloads (sanitized) for forensics.

## Inventory oversell suspicion

1. Freeze checkout (`down` or feature flag if available).  
2. Inspect `inventory_balances` + `inventory_reservations`.  
3. Prefer compensating adjustments via staff inventory APIs with audit notes.

## Data breach suspicion

1. Rotate `APP_KEY` only with full session invalidation plan (high impact).  
2. Rotate DB, Redis, S3, payment, AI credentials.  
3. Export relevant `audit_events` / security events.  
4. Engage legal/compliance as required.

## Communication template

```
SEV-x | ShopMind | <summary>
Impact: <customers/staff>
Status: investigating | mitigating | monitoring | resolved
Next update: <time>
```

## Post-incident

Within 5 business days: timeline, root cause, corrective actions, checklist updates.
