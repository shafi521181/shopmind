# Admin functional audit

Audit date: 2026-11-20. Routes from `admin/src/routes/index.tsx`. APIs from `backend/routes/api.php`.

This pass did not click every admin screen. Route presence is not completeness. Browser evidence that still stands is from P1/P1.1 (dashboard, products, product editor, categories, attributes, orders, customers, inventory, CMS, analytics) and from M6–M8 / F1.1–F1.3 tests for the modules those checkpoints named. Screens outside that set are UNVERIFIED for click-level behavior even when an API exists.

## Cross-cutting

| Check | Result |
|---|---|
| Auth | Sanctum bearer. P1.1: 500/500 concurrent product requests returned 200 after `Env::disablePutenv()` in `backend/bootstrap/app.php`. Do not remove that call. |
| RBAC | Staff routes use `staff:<permission>` plus `account.active`. Support must not change payment status without `finance.manage` (M8-05). |
| Lists | Server pagination, 320 ms search debounce, abort on `useServerTable`. |
| Latency | Warm Apache lists were under 100 ms p95 in P1. Browser usable times in P1.1 were 221–721 ms including Vite dev double-fetch. |
| API origin | `VITE_API_BASE_URL=http://127.0.0.1:8001/api/v1`. |
| Placeholders | AI provider page can show sandbox. Social channel sends are refused in the backend even if a button exists. |

## Module matrix

Legend: Y = API and screen exist and a prior checkpoint or this audit saw the list/load path. P = API exists, screen exists, full CRUD not re-proven this audit. U = screen exists, action depth not inspected this audit.

| Module | Routes | List | Create | View | Edit | Delete | Search / filter / page | Validation | API | Persistence | RBAC | Load / error | Notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Products | `commerce/catalog/products` | Y | Y | Y | Y | P | Y | Y | Y | Y | Y | Y | F1.1 editor. Related products search, not a 50-row preload (P1.1). |
| Categories | `categories` | Y | P | P | P | P | Y | P | Y | Y | Y | Y | List verified in P1.1 browser. |
| Brands | `brands` | P | P | P | P | P | P | P | Y | Y | Y | P | M8 brand delete parse fix. |
| Attributes | `attributes` | Y | P | P | P | P | Y | P | Y | Y | Y | Y | Values route exists. |
| Catalog media | `media` | P | P | P | U | P | P | P | Y | Y | Y | U | |
| Bulk | `bulk` | U | U | — | U | U | U | U | Y | U | Y | U | |
| Inventory stock | `inventory/stock` | Y | — | Y | P | — | Y | P | Y | Y | Y | Y | P1.1 list. |
| Warehouses | `warehouses` | P | P | P | P | U | P | P | Y | Y | Y | U | Dev data: 1 warehouse (P1 count). |
| Movements, adjustments, reservations, transfers | matching routes | P | P | P | U | U | P | P | Y | Y | Y | U | |
| Suppliers, POs, receipts, counts, alerts | matching routes | P | P | P | P | U | P | P | Y | Y | Y | U | P1 counts: suppliers 0, purchase orders 0. |
| Orders | `commerce/orders` | Y | — | Y | P | — | Y | P | Y | Y | Y | Y | Fulfillment actions exist on the API. Dev orders: 1. |
| POS | `commerce/pos/*` | P | P | P | U | U | U | P | Y | Y | Y | U | F1.3 services. Not re-clicked this audit. |
| Customers / 360 | `customers` | Y | P | Y | P | U | Y | P | Y | Y | Y | Y | |
| Segments | `segments` | P | P | P | U | U | P | P | Y | Y | Y | U | Evaluate endpoint exists. |
| Inbox | `inbox` | P | P | Y | P | U | P | P | Y | Y | Y | U | Website channel only. |
| Coupons, campaigns, flash | `growth/promotions/*` | P | P | P | P | P | P | P | Y | Y | Y | U | M8 coupon methods restored. |
| Abandoned carts | `abandoned` | P | — | P | P | — | U | U | Y | Y | Y | U | Mark recovery only. |
| Loyalty, referrals, gift cards | `growth/loyalty/*` | P | P | P | P | P | U | P | Y | Y | Y | U | |
| AI providers, usage, sessions, evals, approvals, search, recommendations, incidents | `ai/*` | P | U | P | P | U | P | P | Y | Y | Y | U | Sandbox is the default provider. |
| CMS homepage, builder, articles, media, nav, forms, SEO | `content/cms/*` | Y | P | P | P | P | P | P | Y | Y | Y | Y | CMS list verified in P1.1. |
| Reviews | `content/reviews` | P | — | P | P | — | P | P | Y | Y | Y | U | P1 count: reviews 0. No AI summary. |
| Finance | `finance/*` | P | U | P | U | U | P | P | Y | Y | Y | U | `payment_transactions` count was 0 in P1. |
| Analytics | `finance/analytics/*` | Y | — | Y | — | — | P | — | Y | Y | Y | Y | P1 warm analytics under 800 ms. |
| Staff, RBAC, SoD, approvals | `admin/users/*` | P | P | P | P | P | P | P | Y | Y | Y | U | Middleware is the enforcement, not the matrix UI. |
| Audit, notifications, webhooks, integrations, security | `admin/settings/*` | P | U | P | U | U | P | U | Y | Y | Y | U | Audit list was in the P1 benchmark set. |

## Add/edit consistency

Product create (`products/new`) and editor (`products/:id`) share the F1.1 editor. Related-product search is edit-only and requires two characters. Other modules were not field-diffed in this audit. Do not treat unmatched Add versus Edit forms as verified.

## Incomplete actions

- Social reply actions cannot deliver. `ChannelProviderManager` always returns `UnavailableLiveChannelProvider` for WhatsApp, Messenger, and Instagram.
- AI suggest refuses when OpenAI is not configured (`ProductAiAssistService`).
- Abandoned-cart recovery marks a cart. A sender job was not found in the routes.
- Finance screens exist while the dev database had zero payment transactions.
