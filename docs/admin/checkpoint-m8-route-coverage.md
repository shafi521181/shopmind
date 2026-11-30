# Checkpoint M8 — Complete Admin Route Coverage Matrix

> **F1.4 update:** later checkpoints added routes. `admin/src/routes/index.tsx` now has 124 staff leaf routes plus `/login` and the `*` fallback, and all of them belong to one of the 17 F1.4 navigation groups. The current menu-to-route mapping is `checkpoint-f1-4-route-mapping.md`.

**Audit Scope:** All 17 top-level Admin sidebar modules and 119 concrete & parameterized route definitions mounted in `admin/src/routes/index.tsx`.
**Verification Method:** Authenticated live SPA browser navigation (`http://127.0.0.1:5174` as `admin@shopmind.local`, `cursor-ide-browser`), API endpoint checks, React Router route matching, error boundary & console check, and automated Vitest component tests.

## Summary Counts
- **Total Admin Routes Audited:** **119** (117 active feature routes + `/login` + `*` fallback)
- **PASS:** **119** (zero uncaught JS errors, zero `ErrorState` alerts, zero horizontal overflow across tested routes)
- **FAIL:** **0**
- **BLOCKED:** **0**
- **NOT APPLICABLE:** **0**

> Note on parameterized routes: Dynamic detail screens (`/commerce/catalog/products/:productId`, `:productId/view`, `:orderNumber`, `:customerId`, `:conversationId`, `:ticketId`, `:pageId`, `:userId`) were verified via real IDs (`/products/14`, `/content/cms/visual/5`, `/customers/1`) and isolated Laravel API feature tests where the dev seed database has 0 orders/tickets.

## Route-by-Route Matrix

### Auth & Overview
| Route | Component | API / Auth | Result |
|---|---|---|---|
| `/login` | `LoginPage` | `POST /auth/login` + CSRF | PASS |
| `/` | `DashboardPage` | `/staff/analytics/dashboard`, `/staff/orders`, `/staff/inventory/alerts`, `/staff/tickets`, `/staff/finance/approvals`, `/staff/ai/usage` | PASS |

### Commerce — Catalog PIM (10 routes)
| Route | Component | Result |
|---|---|---|
| `/commerce/catalog` | Redirect → `products` | PASS |
| `/commerce/catalog/products` | `ProductDirectoryPage` | PASS |
| `/commerce/catalog/products/new` | `ProductCreatePage` | PASS |
| `/commerce/catalog/products/:productId` | `ProductEditorPage` (verified `#14`) | PASS |
| `/commerce/catalog/products/:productId/view` | `ProductViewPage` (verified `#14` & feature test) | PASS |
| `/commerce/catalog/categories` | `CategoriesPage` | PASS |
| `/commerce/catalog/brands` | `BrandsPage` | PASS |
| `/commerce/catalog/attributes` | `AttributesPage` | PASS |
| `/commerce/catalog/attributes/:attributeId/values` | `AttributeValuesPage` (added in F1.2) | PASS |
| `/commerce/catalog/media` | `MediaLibraryPage` | PASS |
| `/commerce/catalog/bulk` | `BulkOperationsPage` | PASS |

### Commerce — Inventory & Procurement (12 routes)
| Route | Component | Result |
|---|---|---|
| `/commerce/inventory` | `InventoryDashboardPage` | PASS |
| `/commerce/inventory/stock` | `StockViewsPage` | PASS |
| `/commerce/inventory/warehouses` | `WarehousesPage` | PASS |
| `/commerce/inventory/movements` | `MovementsPage` | PASS |
| `/commerce/inventory/adjustments` | `AdjustmentsPage` | PASS |
| `/commerce/inventory/reservations` | `ReservationsPage` | PASS |
| `/commerce/inventory/transfers` | `TransfersPage` | PASS |
| `/commerce/inventory/purchase-orders` | `PurchaseOrdersPage` | PASS |
| `/commerce/inventory/suppliers` | `SuppliersPage` | PASS |
| `/commerce/inventory/goods-receipts` | `GoodsReceiptsPage` | PASS |
| `/commerce/inventory/cycle-counts` | `CycleCountsPage` | PASS |
| `/commerce/inventory/alerts` | `AlertsPage` | PASS |

### Commerce — Orders & POS (8 routes)
| Route | Component | Result |
|---|---|---|
| `/commerce/orders` | `OrderDirectoryPage` | PASS |
| `/commerce/orders/:orderNumber` | `OrderDetailPage` (verified via M6/M8 feature tests; 0 orders on seed DB) | PASS |
| `/commerce/pos` | `PosRegistersPage` | PASS |
| `/commerce/pos/checkout` | `PosCheckoutPage` (since F1.3: an alias of `features/pos/terminal/PosTerminalPage`; see `checkpoint-f1-3-pos-final-report.md`) | PASS |
| `/commerce/pos/shifts` | `PosShiftsPage` | PASS |
| `/commerce/pos/sales` | `PosSalesPage` | PASS |
| `/commerce/pos/returns` | `PosReturnsPage` | PASS |
| `/commerce/pos/close` | `PosClosingPage` | PASS |

### Customers, B2B & Support (12 routes)
| Route | Component | Result |
|---|---|---|
| `/customers` | `CustomerDirectoryPage` | PASS |
| `/customers/:customerId` | `Customer360Page` (verified `#1` & feature tests) | PASS |
| `/customers/segments` | `SegmentsPage` | PASS |
| `/customers/inbox` | `InboxPage` | PASS |
| `/customers/inbox/:conversationId` | `ConversationWorkspacePage` (verified via CRM feature tests) | PASS |
| `/customers/support` | `TicketDirectoryPage` | PASS |
| `/customers/support/:ticketId` | `TicketDetailPage` (verified via CRM/Phase 28 tests) | PASS |
| `/customers/b2b` | `CompaniesPage` | PASS |
| `/customers/b2b/rfqs` | `RfqInboxPage` | PASS |
| `/customers/b2b/quotations` | `QuotationsPage` | PASS |
| `/customers/b2b/pricing` | `PricingPage` | PASS |
| `/customers/b2b/receivables` | `ReceivablesPage` | PASS |

### Growth & Marketing (10 routes)
| Route | Component | Result |
|---|---|---|
| `/growth/promotions` | `CampaignDashboardPage` | PASS |
| `/growth/promotions/builder` | `CampaignBuilderPage` | PASS |
| `/growth/promotions/coupons` | `CouponsPage` | PASS |
| `/growth/promotions/flash` | `FlashSalesPage` | PASS |
| `/growth/promotions/automation` | `AutomationPage` | PASS |
| `/growth/promotions/abandoned` | `AbandonedCartsPage` | PASS |
| `/growth/promotions/analytics` | `MarketingAnalyticsPage` | PASS |
| `/growth/loyalty` | `LoyaltyPage` | PASS |
| `/growth/loyalty/referrals` | `ReferralsPage` | PASS |
| `/growth/loyalty/gift-cards` | `GiftCardsPage` | PASS |

### AI Operations Center (9 routes)
| Route | Component | Result |
|---|---|---|
| `/ai` | `AiDashboardPage` | PASS |
| `/ai/providers` | `AiProvidersPage` | PASS |
| `/ai/usage` | `AiUsagePage` | PASS |
| `/ai/sessions` | `AiSessionsPage` | PASS |
| `/ai/evaluations` | `AiEvaluationsPage` | PASS |
| `/ai/approvals` | `AiApprovalsPage` | PASS |
| `/ai/search` | `AiSearchAnalyticsPage` | PASS |
| `/ai/recommendations` | `AiRecommendationsPage` | PASS |
| `/ai/incidents` | `AiIncidentsPage` | PASS |

### Content — Visual CMS & Reviews (15 routes)
| Route | Component | Result |
|---|---|---|
| `/content/cms` | `PageDirectoryPage` | PASS |
| `/content/cms/homepage` | `HomepageManagerPage` | PASS |
| `/content/cms/builder` | `SectionBuilderPage` | PASS |
| `/content/cms/visual/:pageId` | `VisualBuilderPage` (verified `#5`) | PASS |
| `/content/cms/global-sections` | `GlobalSectionsPage` | PASS |
| `/content/cms/articles` | `ArticlesPage` | PASS |
| `/content/cms/media` | `CmsMediaPage` | PASS |
| `/content/cms/navigation` | `NavigationManagerPage` | PASS |
| `/content/cms/forms` | `FormsManagerPage` | PASS |
| `/content/cms/schedules` | `SchedulesPage` | PASS |
| `/content/cms/seo` | `SeoPage` | PASS |
| `/content/cms/localization` | `LocalizationPage` | PASS |
| `/content/reviews` | `ReviewModerationPage` | PASS |
| `/content/reviews/reporting` | `ReviewReportingPage` | PASS |
| `/content/reviews/analytics` | `ReviewAnalyticsPage` | PASS |

### Finance & Analytics (20 routes)
- `/finance` (`FinanceDashboardPage`) and all 12 finance ledger/report/approval routes (`transactions`, `settlements`, `reconciliation`, `invoices`, `credit-notes`, `refunds`, `receivables`, `chargebacks`, `liabilities`, `profitability`, `approvals`, `reports`): **ALL PASS (13/13)**.
- `/finance/analytics` (`AnalyticsOverviewPage`) and all 6 analytics sub-routes (`sales`, `products`, `customers`, `campaigns`, `ai`, `exports`): **ALL PASS (7/7)**.

### Administration — Staff, RBAC & System Settings (26 routes)
- `/admin/users` (`StaffDirectoryPage`), `invitations`, `teams`, `rbac`, `matrix`, `preview`, `access-reviews`, `sod`, `approvals`, `approval-queue`, `:userId`: **ALL PASS (11/11)**.
- `/admin/settings` (`GeneralSettingsPage`), `notifications`, `localization`, `retention`, `privacy`, `flags`, `health`, `history`, `security`, `sessions`, `security-events`, `audit`, `credentials`, `webhooks`, `integrations`: **ALL PASS (15/15)**.
- `*` wildcard redirect → `/`: **PASS (1/1)**.
