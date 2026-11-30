# COM-2B Account Orders root cause

## COM-2A symptom

Customer login returned HTTP 200, then navigation to `/account/orders` aborted or timed out under Playwright (`networkidle` / redirect race). Customer order APIs still returned ownership-correct data.

## Isolated environment

| Item | Value |
| --- | --- |
| Database | `shopmind_com2b` |
| API | `http://127.0.0.1:8023` |
| Storefront | `http://127.0.0.1:3023` |
| Protected saree | absent from isolated catalog (`total=0`) |

## Findings

### 1. Login hydration (application defect — fixed)

Before React hydrated, Playwright could submit the sign-in form as a native GET. Credentials appeared in the query string and the SPA login path did not run.

Evidence after fix (`data-shopmind-auth-ready`, `method="post"`, `preventDefault`, `suppressHydrationWarning` on inputs):

- CSRF cookie issued
- `POST /api/v1/auth/login` → 200
- Redirect to `/account/orders` with order numbers visible

### 2. Order list (not a backend defect)

With a hydrated session:

- Browser journey reached Order history
- `fetch('/api/v1/customer/orders', { credentials: 'include' })` → 200 in ~91–363 ms
- Seeded orders `ORD-20261121-COPI74IE` and `ORD-20261121-V081LGKF` rendered

### 3. Order detail compile hang (runner / Next cache — not a domain defect)

First attempt to open `/account/orders/[ref]` hung with Next logging `○ Compiling /account/orders/[ref] …` and never completing. A cold `curl` warm also hung. Webpack pack rename `ENOENT` had appeared earlier.

After stopping the isolated Next process, deleting `storefront/.next`, and restarting on 3023:

| Route | Status | Warm time |
| --- | --- | --- |
| `/sign-in` | 200 | ~27 s first compile |
| `/account/orders` | 200 | ~9.3 s |
| `/account/orders/ORD-20261121-COPI74IE` | 200 | ~3.6 s |

Subsequent browser detail navigation passed.

### 4. Classification

| Layer | Verdict |
| --- | --- |
| Order history API | Healthy |
| Account Orders list UI | Healthy after login fix |
| Account Order detail UI | Healthy after Next cache clear |
| COM-2A timeout | Mix of login hydration flake + Playwright wait strategy + corrupted/stuck Next compile — not an unresolved inventory/order service bug |

## Code changes kept

- `SignInDesignView.tsx` — auth-ready marker and native-submit defenses
- `LiveCartProvider.tsx` — `data-shopmind-cart-ready` for commerce readiness (checkout flake sibling)
- `PurchasePanel.tsx` — disable Add while live cart is loading
