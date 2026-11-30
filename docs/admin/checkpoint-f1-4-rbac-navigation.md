# Checkpoint F1.4: RBAC-Aware Navigation

## Principles

- **Existing permission keys only.** No keys were added, and the backend `RbacSeeder` is unchanged.
- **No role-name checks.** Navigation filters on the effective permission list returned by `/auth/me` (`hasAnyPermission`). Role names are only displayed.
- **UI hiding is not authorisation.** Three layers protect each page:
  1. The sidebar and search hide what the user can't use.
  2. Each feature layout wraps its routes in `RequirePermission`, which shows a "Permission required" state for a typed or bookmarked URL.
  3. The backend `staff:*` middleware returns 403 independently.

## Access rules (aligned with the API permissions)

| Area | Navigation access |
|---|---|
| Dashboard | `admin.access` |
| POS | `pos.operate` or `pos.manage`. POS Returns requires `pos.manage`. |
| Catalog, Product Reviews, Review Reports | `catalog.manage` |
| Orders | `orders.manage` |
| Customers, Segments, Customer 360° | `crm.view` |
| Support Tickets | `tickets.manage` |
| Customer Messages | `tickets.manage` **and** (`crm.view` or `crm.manage`), matching the inbox API |
| Inventory and Procurement | `inventory.manage` |
| Coupons, Campaigns, Flash Sales, Promotion tools | `promotions.manage` |
| Loyalty, Gift Cards, Referrals, Abandoned Carts | `loyalty.manage` (the API guard for these endpoints) |
| Website & CMS, SEO pages, Languages | `cms.view` |
| AI Operations | `ai.view` |
| Analytics & Reports | `analytics.view`. Export mutations stay `analytics.export` on the backend. |
| Finance, and B2B › Credit & Receivables | `finance.view` |
| Companies, Pricing, Quotations, RFQs | `b2b.view` |
| Staff & Permissions | `users.view` |
| Notifications & Integrations, most System settings, Sitemap & Robots | `settings.manage` |
| Security & Sessions | any of `settings.manage`, `security.view`, `security.manage`, `audit.view` |
| Audit Logs | `audit.view` |

## Filtering behaviour

- `filterNavByPermissions` removes entries the user can't access, and missing or merged entries for everyone.
- It drops a group when nothing but a context entry would remain, so there are no empty groups.
- Search runs on the filtered groups, so a user can't discover unauthorised destinations through it.
- Collapsed-mode icons and the "Current section" trail use the same filtered groups.

## Verified results

| Check | Method | Result |
|---|---|---|
| Admin sees all 17 groups | unit test (`ALL_PERMISSIONS`) and live browser as `admin@shopmind.local` | Pass: 17 groups and 96 links rendered. |
| Support role (`admin.access`, `users.view`, `orders.manage`, `crm.view`, `tickets.manage`, `kb.manage`, `ai.view`, `cms.view`, `b2b.view`, `pos.operate`, `analytics.view`) | unit test with the seeded Support permission list | Pass: 11 groups (Dashboard, POS, Orders, Customers, CMS, AI, Analytics, B2B, Reviews & Support, SEO, Staff). POS Returns, B2B Credit & Receivables, Sitemap & Robots and Product Reviews are hidden; Customer Messages is shown. |
| Customer Messages needs both permissions | unit test | Pass |
| No permissions shows nothing | unit test | Pass |
| Search respects permissions ("coupon" finds nothing for Support) | unit test | Pass |
| Sidebar hides an unauthorised group in the rendered component | `Sidebar.test.tsx` | Pass |
| Direct URL to an unauthorised area shows the "Permission required" state | `RequirePermission.test.tsx` (new) | Pass |
| Backend refuses unauthorised staff | `php artisan test`, full suite | Pass: 193 tests. The authorization-focused subset (Phase29 security, M6, M7, Governance, Finance, B2B/POS, account lifecycle, F1.2, F1.3) passed separately: 45 tests, 664 assertions. |

**Not done in the browser:** RBAC as a non-Admin user. The only other staff account in the dev database is a Manager created during M4 invite acceptance, and its password is not documented. I didn't reset its password or create new staff accounts to test with. The non-Admin checks above therefore come from unit and feature tests.
