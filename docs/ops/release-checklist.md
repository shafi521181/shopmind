# Release Checklist

Use for **staging** first. Production requires incident-commander + product sign-off.  
Check boxes only with evidence (URL, screenshot, log correlation ID).

## A. Pre-flight

- [ ] Phase 29 blockers reviewed (`docs/testing/release-blockers.md`)  
- [ ] `APP_DEBUG=false`, `APP_ENV=production`  
- [ ] Secrets loaded from vault (not git)  
- [ ] TLS valid for www / admin / api  
- [ ] MySQL backup taken  
- [ ] Redis up; queue worker running  
- [ ] `PAYMENT_PROVIDER` still `sandbox` **unless** live go-live ticket approved  
- [ ] Storefront `INTEGRATION_MODE=live`, fixtures all `false`  
- [ ] CORS origins match production hosts  
- [ ] `composer audit` clean; storefront `npm audit --omit=dev` reviewed  

## B. Deploy

- [ ] `CONFIRM=YES` only when intended  
- [ ] Migrations applied  
- [ ] `config:cache` / `route:cache`  
- [ ] `queue:restart`  
- [ ] Scheduler timer active  
- [ ] Rollback tag recorded  

## C. Verification (33–46)

| # | Check | Pass? | Evidence |
|---|-------|-------|----------|
| 33 | Storefront smoke (home, shop, cart) | | |
| 34 | Admin login + permission deny for Support on settings | | |
| 35 | Product listing (published only) | | |
| 36 | Search (or honest unavailable fallback) | | |
| 37 | Cart token + server totals | | |
| 38 | Checkout session create/submit | | |
| 39 | Payment provider verification | | **Sandbox only unless approved** |
| 40 | Order confirmation / order number | | |
| 41 | Inventory reservation reflected | | |
| 42 | Shipping integration | | Sandbox fictional OK |
| 43 | AI Assistant (no invented stock/price) | | |
| 44 | Customer account / orders show | | |
| 45 | Email/SMS | | Skip if providers unset |
| 46 | Refund + support ticket path | | |

## D. Sign-off

| Role | Name | Date | Staging | Production |
|------|------|------|---------|------------|
| DevOps | | | ☐ | ☐ |
| Backend lead | | | ☐ | ☐ |
| Product | | | ☐ | ☐ |
| Security | | | ☐ | ☐ |

**Production live payments:** ☐ Approved / ☐ **Not approved (default)**
