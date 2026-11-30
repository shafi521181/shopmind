# Development priorities

Audit date: 2026-11-20. This replaces the assumption that the old F1 sequence is the right order. F1.1 product editor, F1.3 POS services, M6–M8 admin APIs, and P1/P1.1 performance are already in the tree. The hole is customer-facing commerce truth.

## Launch-critical

| Rank | Theme | Why |
|---|---|---|
| A | Core commerce correctness | Cart and checkout on the storefront are fixture adapters. A customer cannot buy through the live API. |
| B | Catalog honesty | Shop can read the live catalog. Deals, some category/brand shells, and homepage/journal still render design fixtures. |
| C | Checkout and order lifecycle | COD and online providers exist on the API and are unused by the storefront. Tracking and returns pages are unverified. |
| D | Admin operations on a real order | Order, shipment, COD, and refund screens need one real unpaid or COD order exercised end to end. Do not invent paid orders. |
| E | Storefront account | Login exists. Order history, addresses, and wishlist persistence are not launch-complete. |

## After a truthful purchase path

| Rank | Theme | Why |
|---|---|---|
| F | AI shopping assistant | Sandbox is safe and must stay the fallback. Live OpenAI is optional and must stay grounded on MySQL prices. |
| G | Advanced AI | Review summary, forecast, visual search, and fraud scoring are not started. They do not unblock launch. |
| H | Enterprise | POS, B2B, loyalty, multi-warehouse, abandoned cart, and social inbox are partial or blocked. Post-launch. |
| I | Production readiness | PWA, GA4, CAPI, FX, Redis, and real payment credentials. |

## Do not do next

- More admin screens for modules that already have routes.
- Social channel UI that still cannot send.
- Feature work that removes `Env::disablePutenv()` or points the API back at `php artisan serve` port 8000.
- `migrate:fresh`, fake paid orders, or payment credential edits.

## Effort bands

| Band | Meaning |
|---|---|
| 2–5 days | One storefront surface, existing API |
| 1–2 weeks | Cart plus checkout, or CMS homepage cutover |
| 2–3 weeks | Payment return URLs, COD, and order account |
| 3 weeks or more | New providers (visual search, fraud, FX, official WhatsApp) |
