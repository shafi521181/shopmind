# Known Limitations & Deferred Features

**Honest status as of Phase 30 (2026-11-16).**

## Blockers to production commerce

| Limitation | Impact |
|------------|--------|
| Live payment credentials / go-live tests incomplete | Keep sandbox + COD only |
| Shipping courier credentials optional | Fictional sandbox tracking labels only |
| Meilisearch often disabled | Limited search ranking |
| OpenAI optional | AI sandbox / hybrid fixtures |
| CMS → homepage full section map incomplete | Homepage may show empty commerce when fixtures off |
| Public catalog omits stock availability | Storefront shows `unknown` stock from API |
| Playwright e2e not green in last CI-less run (browser CDN) | Re-run after `playwright install` on networked agents |
| Storefront postcss transitive advisories | Track Next 16 upgrade as separate project |
| Admin `package-lock.json` missing | Audit reproducibility weak |

## Deferred / not claimed

- Marketplace multi-seller  
- Full OpenAPI generator  
- Lighthouse CI / CWV budgets  
- Checkout load-test harness  
- Complete UI i18n (beyond AI Bangla hints)  
- Auto production deploy from GitHub Actions  

## What works today (local/staging with sandbox)

- Catalog publish → public list/show contracts  
- Cart + server pricing + inventory reservation concurrency tests  
- Checkout COD / sandbox payment webhooks (idempotent, signed)  
- Staff RBAC, audit, governance settings  
- AI grounding + injection heuristics (sandbox)  
- B2B RFQ / POS / finance feature suites  
- Hybrid storefront adapters for demos  

## Product decisions still open

1. When to expose public stock/availability.  
2. Payment provider primary for BD (SSLCommerz vs bKash vs other).  
3. Whether admin is same-site cookie domain or separate apex.
