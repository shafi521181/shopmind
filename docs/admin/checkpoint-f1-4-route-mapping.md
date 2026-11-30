# Checkpoint F1.4: Route Mapping

**Route audit:** `admin/src/routes/index.tsx` declares **124 staff leaf routes**, plus `/login` and the `*` fallback. None were removed or renamed.

The test `navigation.test.ts` enforces this. It parses the route file and checks that:

- there are exactly 124 routes;
- every legacy deep link still exists;
- every navigation target and `match` pattern is a declared route;
- every route resolves to exactly one owning group.

## Classification key

| Brief classification | Config `mapping` | Sidebar behaviour |
|---|---|---|
| EXISTING AND FUNCTIONAL | `functional` | Clickable link. |
| EXISTING AND FUNCTIONAL (detail page) | `context` | Listed only while the detail page is open (it needs an ID). |
| EXISTING UNDER DIFFERENT NAME | `renamed` | Clickable link to the equivalent page, filtered view, tab or section. |
| DUPLICATE NAVIGATION TARGET | `shortcut` | Clickable link to another group's canonical entry. It never owns active state and is excluded from search. |
| DUPLICATE NAVIGATION TARGET | `merged` | Not rendered. Folded into the canonical entry in the same group. |
| MISSING FUNCTIONAL ROUTE | `missing` | Not rendered and not searchable. Recorded with a reason. |
| EXISTING BUT BROKEN | n/a | One case, fixed (see the B2B and Finance section). |

## Totals (109 approved submenus)

| Mapping | Count |
|---|---|
| functional | 70 |
| renamed | 23 |
| context | 2 |
| shortcut | 3 |
| merged | 2 |
| missing | 9 |

That leaves **98 rendered entries** (96 always visible plus 2 context entries) and **11 not rendered**.

## Full mapping

In the tables below, a "§section" route opens that section of the page (the `#hash` in the URL).

### 01 Dashboard
| Submenu | Classification | Target |
|---|---|---|
| Executive Overview | functional | `/` |
| Live Sales | **missing** | The dashboard loads KPIs once; there's no real-time or today-scoped sales feed. |
| Quick Actions | **missing** | Only two queue links exist on the dashboard. |

### 02 Point of Sale (POS)
| Submenu | Classification | Target |
|---|---|---|
| New Sale | functional | `/commerce/pos/checkout` |
| Sales History | functional | `/commerce/pos/sales` |
| Held Carts | renamed | `/commerce/pos/checkout?panel=held` (the terminal's held-carts dialog) |
| POS Returns | functional | `/commerce/pos/returns` (`pos.manage`) |
| Cashier Shifts | functional | `/commerce/pos/shifts` |
| Receipts | **merged** → Sales History | Receipt view and reprint are per sale; there's no receipts list. |

Secondary: Registers `/commerce/pos`, Register closing `/commerce/pos/close`.

### 03 Products & Catalog
| Submenu | Classification | Target |
|---|---|---|
| All Products | functional | `/commerce/catalog/products`. Also active on `/commerce/catalog`, `/products/:productId` and `/products/:productId/view`. |
| Add Product | functional | `/commerce/catalog/products/new` |
| Categories | functional | `/commerce/catalog/categories` |
| Brands | functional | `/commerce/catalog/brands` |
| Attributes & Values | functional | `/commerce/catalog/attributes` and `/attributes/:attributeId/values` |
| Product Reviews | **shortcut** → Reviews & Support › Product Reviews | `/content/reviews` |
| Bulk Import / Export | **missing** | `/commerce/catalog/bulk` only bulk-changes status; there's no CSV import or export. |
| Media Library | functional | `/commerce/catalog/media` |

Secondary: Bulk status update `/commerce/catalog/bulk`.

### 04 Orders & Fulfillment
| Submenu | Classification | Target |
|---|---|---|
| All Orders | functional | `/commerce/orders` and `/commerce/orders/:orderNumber` |
| Pending Orders | renamed | `/commerce/orders?orders_status=placed`. "placed" is the real new-order status; there's no "pending" status. |
| Fulfillment | renamed | `/commerce/orders?orders_fulfillment_status=unfulfilled`. Pick, pack and dispatch happen in Order detail. |
| Shipments & Tracking | **missing** | Shipments exist only inside Order detail. |
| Returns & Refunds | **missing** | Handled per order; Finance has a read-only refund ledger. |

### 05 Customers & CRM
| Submenu | Classification | Target |
|---|---|---|
| All Customers | functional | `/customers` |
| Customer 360° | context | `/customers/:customerId` |
| Customer Segments | functional | `/customers/segments` |
| Customer Notes | **missing** | Notes are per customer inside Customer 360°. |
| Support Tickets | functional (canonical) | `/customers/support` and `/customers/support/:ticketId` |

### 06 Inventory & Procurement
| Submenu | Classification | Target |
|---|---|---|
| Stock Overview | renamed | `/commerce/inventory` (inventory dashboard) |
| Stock Movements | functional | `/commerce/inventory/movements` |
| Adjustments | functional | `/commerce/inventory/adjustments` |
| Warehouses | functional | `/commerce/inventory/warehouses` |
| Stock Transfers | functional | `/commerce/inventory/transfers` |
| Suppliers | functional | `/commerce/inventory/suppliers` |
| Purchase Orders | functional | `/commerce/inventory/purchase-orders` |
| Goods Receipts | functional | `/commerce/inventory/goods-receipts` |

Secondary: SKU stock, Reservations, Cycle counts, Stock alerts.

### 07 Marketing & Growth
| Submenu | Classification | Target |
|---|---|---|
| Coupons | functional | `/growth/promotions/coupons` |
| Campaigns | functional | `/growth/promotions` and `/growth/promotions/builder` |
| Flash Sales | functional | `/growth/promotions/flash` |
| Loyalty & Rewards | functional | `/growth/loyalty` |
| Gift Cards | functional | `/growth/loyalty/gift-cards` |
| Referrals | functional | `/growth/loyalty/referrals` |
| Abandoned Carts | functional | `/growth/promotions/abandoned` (`loyalty.manage`, matching its API) |
| Automations | **missing** | `/growth/promotions/automation` is a promotion quote simulator and discount reversal tool, not marketing automation. |

Secondary: Promotion quote & reversal `/growth/promotions/automation`, Promotion analytics `/growth/promotions/analytics`.

### 08 Website & CMS
| Submenu | Classification | Target |
|---|---|---|
| Homepage Builder | renamed | `/content/cms/homepage` |
| All Pages | functional | `/content/cms` and `/content/cms/builder` |
| Visual Page Builder | context | `/content/cms/visual/:pageId` |
| Global Sections | functional | `/content/cms/global-sections` |
| Navigation & Footer | functional | `/content/cms/navigation` |
| Blog & Articles | functional | `/content/cms/articles` |
| Forms | functional | `/content/cms/forms` |
| Media Assets | functional | `/content/cms/media` |
| Publishing & Revisions | renamed | `/content/cms/schedules`. Revisions (diff and restore) live in the Visual Page Builder. |

Secondary (hidden from search): Section builder `/content/cms/builder`. It needs `?page=`.

### 09 AI Operations
| Submenu | Classification | Target |
|---|---|---|
| AI Dashboard | functional | `/ai` |
| AI Providers | functional | `/ai/providers` |
| AI Assistant | renamed | `/ai/sessions` (review of storefront assistant conversations; there's no staff chat) |
| AI Search Analytics | functional | `/ai/search` |
| AI Recommendations | functional | `/ai/recommendations` |
| AI Content Drafts | renamed | `/ai/approvals?tab=catalog` |
| Approval Queue | renamed | `/ai/approvals` (support reply drafts tab) |
| AI Usage & Costs | functional | `/ai/usage` |
| AI Incidents | functional | `/ai/incidents` |

Secondary: AI quality evaluations `/ai/evaluations`.

### 10 Analytics & Reports
| Submenu | Classification | Target |
|---|---|---|
| Sales Analytics | functional | `/finance/analytics/sales` |
| Product Performance | functional | `/finance/analytics/products` |
| Customer Analytics | functional | `/finance/analytics/customers` |
| Marketing Analytics | functional | `/finance/analytics/campaigns` |
| AI Analytics | functional | `/finance/analytics/ai` |
| Export Reports | functional | `/finance/analytics/exports` |

Secondary: Analytics overview `/finance/analytics`.

### 11 Finance
| Submenu | Classification | Target |
|---|---|---|
| Transactions | functional | `/finance/transactions` |
| Payments | **merged** → Transactions | The only payments list is the payment-transactions ledger. |
| Settlements | functional | `/finance/settlements` |
| Invoices | functional | `/finance/invoices` |
| Refunds & Chargebacks | renamed | `/finance/refunds` and `/finance/chargebacks` |
| Reconciliation | functional | `/finance/reconciliation` |
| Receivables | functional (canonical) | `/finance/receivables` |

Secondary: Finance dashboard, Chargebacks, Credit notes, Liabilities, Profitability, Finance approvals, Finance reports & exports.

### 12 B2B & Corporate
| Submenu | Classification | Target |
|---|---|---|
| Companies | functional | `/customers/b2b` |
| Corporate Pricing | functional | `/customers/b2b/pricing` |
| Quotations | functional | `/customers/b2b/quotations` |
| Credit & Receivables | **shortcut** → Finance › Receivables | `/finance/receivables` (`finance.view`) |

Secondary: RFQ inbox `/customers/b2b/rfqs`, B2B receivables overview `/customers/b2b/receivables` (`finance.view`).

**EXISTING BUT BROKEN, fixed.** `/customers/b2b/receivables` used to be offered to `b2b.view` users, but its API (`/staff/finance/receivables`) requires `finance.view`. Users without it got a failed request. Two changes fix this:

- The page now checks `finance.view` and explains the requirement.
- The menu entry links to the canonical Finance page with `finance.view` access.

### 13 Reviews & Support
| Submenu | Classification | Target |
|---|---|---|
| Product Reviews | functional (canonical) | `/content/reviews` |
| Review Reports | renamed | `/content/reviews/reporting` (moderation reporting; there's no customer abuse-report feature) |
| Support Tickets | **shortcut** → Customers & CRM › Support Tickets | `/customers/support` |
| Customer Messages | renamed | `/customers/inbox` and `/customers/inbox/:conversationId` |

Secondary: Review analytics `/content/reviews/analytics`.

### 14 SEO & Localization
| Submenu | Classification | Target |
|---|---|---|
| SEO Dashboard | renamed | `/content/cms/seo` |
| Metadata & Indexing | renamed | `/content/cms/seo#metadata` |
| Redirects | renamed | `/content/cms/seo#redirects` |
| Sitemap & Robots | renamed | `/admin/settings#seo-indexing` (`settings.manage`) |
| Languages & Translations | renamed | `/content/cms/localization` (per-locale inventory; there's no translation editor) |

### 15 Staff & Permissions
| Submenu | Classification | Target |
|---|---|---|
| Staff Directory | functional | `/admin/users` and `/admin/users/:userId` |
| Invite Staff | functional | `/admin/users/invitations` |
| Roles | functional | `/admin/users/rbac` |
| Permission Matrix | functional | `/admin/users/matrix` |
| Teams | functional | `/admin/users/teams` |
| Access Reviews | functional | `/admin/users/access-reviews` |
| Approval Policies | functional | `/admin/users/approvals` |

Secondary: Effective permissions preview, Separation of duties, Governance approval queue.

### 16 Notifications & Integrations
| Submenu | Classification | Target |
|---|---|---|
| Notification Templates | functional | `/admin/settings/notifications` |
| Delivery Logs | renamed | `/admin/settings/notifications#delivery-logs` |
| Email / SMS / WhatsApp | renamed | `/admin/settings/notifications#channels` (read-only channel readiness; provider keys stay in server env) |
| Webhooks | functional | `/admin/settings/webhooks` |
| Integrations | functional | `/admin/settings/integrations` |

Secondary: API credentials `/admin/settings/credentials`.

### 17 System & Settings
| Submenu | Classification | Target |
|---|---|---|
| Store Profile | renamed | `/admin/settings` (General settings §store-profile) |
| Commerce Settings | renamed | `/admin/settings#commerce-defaults` |
| Payment Settings | **missing** | No UI; gateway credentials live in server env. |
| Shipping Settings | **missing** | No UI. |
| Feature Flags | functional | `/admin/settings/flags` |
| Security & Sessions | renamed | `/admin/settings/security`, plus `/sessions` and `/security-events` |
| Audit Logs | functional | `/admin/settings/audit` (`audit.view`) |
| System Health | functional | `/admin/settings/health` |
| Privacy & Retention | renamed | `/admin/settings/privacy` and `/admin/settings/retention` |
| Configuration History | functional | `/admin/settings/history` |

Secondary: Sessions & devices, Security events, Data retention, Locale, currency & timezone.

## Missing functional routes (9), not in clickable navigation

1. Dashboard › Live Sales
2. Dashboard › Quick Actions
3. Products & Catalog › Bulk Import / Export
4. Orders & Fulfillment › Shipments & Tracking
5. Orders & Fulfillment › Returns & Refunds
6. Customers & CRM › Customer Notes
7. Marketing & Growth › Automations
8. System & Settings › Payment Settings
9. System & Settings › Shipping Settings

No placeholder pages were created for them.
