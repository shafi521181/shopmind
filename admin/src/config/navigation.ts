/**
 * Approved F1.4 information architecture: 17 groups, approved labels in approved order.
 *
 * Sidebar visibility is UX only — every route is still guarded by its layout
 * (`RequirePermission`) and by backend `staff:*` middleware.
 *
 * Mapping classification (see docs/admin/checkpoint-f1-4-route-mapping.md):
 * - functional: existing route with the same workflow.
 * - renamed:    existing equivalent workflow under another name (filtered view, page section or tab).
 * - shortcut:   secondary entry for a workflow owned by another group's canonical entry.
 * - context:    parameterised detail page; listed only while it is open.
 * - merged:     second label for the same page inside the group; folded into `canonical` (not rendered).
 * - missing:    no functional route; kept out of the clickable navigation.
 */

export type NavAccess = {
  /** At least one of these permissions. */
  anyOf?: readonly string[];
  /** Every one of these permissions. */
  allOf?: readonly string[];
};

export type NavMapping = "functional" | "renamed" | "shortcut" | "context" | "merged" | "missing";

export type NavEntry = {
  id: string;
  label: string;
  mapping: NavMapping;
  /** Pathname with optional `?query` and `#hash` requirements. Absent for merged/missing entries. */
  to?: string;
  access?: NavAccess;
  /** Extra route patterns (React Router syntax) that activate this entry. */
  match?: readonly string[];
  keywords?: readonly string[];
  /** Entry id that owns the workflow (shortcut / merged). */
  canonical?: string;
  note?: string;
};

/** Existing routes outside the approved labels: searchable and owned by a group, not listed in the sidebar. */
export type NavSecondaryRoute = {
  id: string;
  label: string;
  to: string;
  access: NavAccess;
  keywords?: readonly string[];
  /** Matching only — never listed in search (e.g. needs a query parameter to be useful). */
  hidden?: boolean;
};

export type NavIconName =
  | "layout-dashboard"
  | "monitor"
  | "package"
  | "shopping-cart"
  | "users"
  | "warehouse"
  | "megaphone"
  | "panels-top-left"
  | "brain-circuit"
  | "chart-no-axes-combined"
  | "wallet"
  | "building-2"
  | "message-square"
  | "globe"
  | "shield-check"
  | "bell"
  | "settings";

export type NavGroup = {
  id: string;
  label: string;
  icon: NavIconName;
  entries: NavEntry[];
  secondary: NavSecondaryRoute[];
};

const any = (...anyOf: string[]): NavAccess => ({ anyOf });

const STAFF = any("admin.access");
const POS = any("pos.operate", "pos.manage");
const CATALOG = any("catalog.manage");
const ORDERS = any("orders.manage");
const CRM = any("crm.view");
const TICKETS = any("tickets.manage");
const INVENTORY = any("inventory.manage");
const PROMOTIONS = any("promotions.manage");
const LOYALTY = any("loyalty.manage");
const CMS = any("cms.view");
const AI = any("ai.view");
const ANALYTICS = any("analytics.view");
const FINANCE = any("finance.view");
const B2B = any("b2b.view");
const USERS = any("users.view");
const SETTINGS = any("settings.manage");
const SECURITY = any("security.view");
const SETTINGS_AREA = any("settings.manage", "security.view", "security.manage", "audit.view");

export const navigationGroups: NavGroup[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: "layout-dashboard",
    entries: [
      { id: "dashboard-overview", label: "Executive Overview", mapping: "functional", to: "/", access: STAFF, keywords: ["home", "kpi", "dashboard"] },
      {
        id: "dashboard-live-sales",
        label: "Live Sales",
        mapping: "missing",
        note: "The dashboard loads KPIs once for the API's default window; there is no real-time or today-scoped sales feed.",
      },
      {
        id: "dashboard-quick-actions",
        label: "Quick Actions",
        mapping: "missing",
        note: "Only two 'quick operational queue' links exist on the dashboard; there is no quick-actions surface.",
      },
    ],
    secondary: [],
  },
  {
    id: "pos",
    label: "Point of Sale (POS)",
    icon: "monitor",
    entries: [
      { id: "pos-new-sale", label: "New Sale", mapping: "functional", to: "/commerce/pos/checkout", access: POS, keywords: ["cashier", "checkout", "terminal", "till"] },
      { id: "pos-sales-history", label: "Sales History", mapping: "functional", to: "/commerce/pos/sales", access: POS, keywords: ["receipts", "reprint", "payments"] },
      {
        id: "pos-held-carts",
        label: "Held Carts",
        mapping: "renamed",
        to: "/commerce/pos/checkout?panel=held",
        access: POS,
        keywords: ["hold", "parked", "resume"],
        note: "Opens the terminal's Held carts dialog (backend held-carts list for the shift's register).",
      },
      { id: "pos-returns", label: "POS Returns", mapping: "functional", to: "/commerce/pos/returns", access: any("pos.manage"), keywords: ["refund", "exchange"] },
      { id: "pos-shifts", label: "Cashier Shifts", mapping: "functional", to: "/commerce/pos/shifts", access: POS, keywords: ["shift", "float"] },
      {
        id: "pos-receipts",
        label: "Receipts",
        mapping: "merged",
        canonical: "pos-sales-history",
        note: "Receipt view and reprint live in Sales History ('View receipt'); there is no separate receipts list.",
      },
    ],
    secondary: [
      { id: "pos-registers", label: "Registers", to: "/commerce/pos", access: POS, keywords: ["register", "counter"] },
      { id: "pos-closing", label: "Register closing", to: "/commerce/pos/close", access: POS, keywords: ["cash up", "reconcile", "close shift"] },
    ],
  },
  {
    id: "catalog",
    label: "Products & Catalog",
    icon: "package",
    entries: [
      {
        id: "catalog-products",
        label: "All Products",
        mapping: "functional",
        to: "/commerce/catalog/products",
        access: CATALOG,
        match: ["/commerce/catalog", "/commerce/catalog/products/:productId", "/commerce/catalog/products/:productId/view"],
        keywords: ["product", "sku", "pim", "edit product"],
      },
      { id: "catalog-add-product", label: "Add Product", mapping: "functional", to: "/commerce/catalog/products/new", access: CATALOG, keywords: ["create product", "new product"] },
      { id: "catalog-categories", label: "Categories", mapping: "functional", to: "/commerce/catalog/categories", access: CATALOG, keywords: ["taxonomy"] },
      { id: "catalog-brands", label: "Brands", mapping: "functional", to: "/commerce/catalog/brands", access: CATALOG },
      {
        id: "catalog-attributes",
        label: "Attributes & Values",
        mapping: "functional",
        to: "/commerce/catalog/attributes",
        access: CATALOG,
        match: ["/commerce/catalog/attributes/:attributeId/values"],
        keywords: ["attribute", "variant options", "size", "color", "values"],
      },
      { id: "catalog-reviews", label: "Product Reviews", mapping: "shortcut", to: "/content/reviews", access: CATALOG, canonical: "support-reviews" },
      {
        id: "catalog-bulk",
        label: "Bulk Import / Export",
        mapping: "missing",
        note: "CSV and XLSX import, export, and status changes are on /commerce/catalog/bulk. This menu row stays unlinked; use Bulk status update.",
      },
      { id: "catalog-media", label: "Media Library", mapping: "functional", to: "/commerce/catalog/media", access: CATALOG, keywords: ["images", "photos"] },
    ],
    secondary: [
      { id: "catalog-bulk-status", label: "Bulk status update", to: "/commerce/catalog/bulk", access: CATALOG, keywords: ["bulk", "publish", "archive"] },
    ],
  },
  {
    id: "orders",
    label: "Orders & Fulfillment",
    icon: "shopping-cart",
    entries: [
      { id: "orders-all", label: "All Orders", mapping: "functional", to: "/commerce/orders", access: ORDERS, match: ["/commerce/orders/:orderNumber"], keywords: ["order"] },
      {
        id: "orders-pending",
        label: "Pending Orders",
        mapping: "renamed",
        to: "/commerce/orders?orders_status=placed",
        access: ORDERS,
        keywords: ["new orders", "placed"],
        note: "Order directory filtered to status 'placed' (new, not yet processed). There is no separate 'pending' order status.",
      },
      {
        id: "orders-fulfillment",
        label: "Fulfillment",
        mapping: "renamed",
        to: "/commerce/orders?orders_fulfillment_status=unfulfilled",
        access: ORDERS,
        keywords: ["pick", "pack", "dispatch", "allocate"],
        note: "Directory filtered to unfulfilled orders; allocate/pick/pack/dispatch run in Order detail. No dedicated fulfillment queue.",
      },
      {
        id: "orders-shipments",
        label: "Shipments & Tracking",
        mapping: "missing",
        note: "Shipments and tracking sync exist only inside each Order detail; there is no shipment list.",
      },
      {
        id: "orders-returns",
        label: "Returns & Refunds",
        mapping: "missing",
        note: "Web-order returns and refunds run per order in Order detail; Finance has a read-only refund ledger. No returns list.",
      },
    ],
    secondary: [],
  },
  {
    id: "customers",
    label: "Customers & CRM",
    icon: "users",
    entries: [
      { id: "customers-all", label: "All Customers", mapping: "functional", to: "/customers", access: CRM, keywords: ["customer", "crm"] },
      {
        id: "customers-360",
        label: "Customer 360°",
        mapping: "context",
        to: "/customers/:customerId",
        access: CRM,
        note: "Per-customer page opened from All Customers; listed only while open.",
      },
      { id: "customers-segments", label: "Customer Segments", mapping: "functional", to: "/customers/segments", access: CRM, keywords: ["segment", "audience"] },
      {
        id: "customers-notes",
        label: "Customer Notes",
        mapping: "missing",
        note: "Internal notes are per customer inside Customer 360°; there is no cross-customer notes page.",
      },
      {
        id: "customers-tickets",
        label: "Support Tickets",
        mapping: "functional",
        to: "/customers/support",
        access: TICKETS,
        match: ["/customers/support/:ticketId"],
        keywords: ["ticket", "helpdesk", "support"],
      },
    ],
    secondary: [],
  },
  {
    id: "inventory",
    label: "Inventory & Procurement",
    icon: "warehouse",
    entries: [
      { id: "inventory-overview", label: "Stock Overview", mapping: "renamed", to: "/commerce/inventory", access: INVENTORY, keywords: ["inventory", "stock"], note: "Inventory dashboard." },
      { id: "inventory-movements", label: "Stock Movements", mapping: "functional", to: "/commerce/inventory/movements", access: INVENTORY, keywords: ["ledger"] },
      { id: "inventory-adjustments", label: "Adjustments", mapping: "functional", to: "/commerce/inventory/adjustments", access: INVENTORY },
      { id: "inventory-warehouses", label: "Warehouses", mapping: "functional", to: "/commerce/inventory/warehouses", access: INVENTORY, keywords: ["bins", "locations"] },
      { id: "inventory-transfers", label: "Stock Transfers", mapping: "functional", to: "/commerce/inventory/transfers", access: INVENTORY },
      { id: "inventory-suppliers", label: "Suppliers", mapping: "functional", to: "/commerce/inventory/suppliers", access: INVENTORY, keywords: ["vendor"] },
      { id: "inventory-purchase-orders", label: "Purchase Orders", mapping: "functional", to: "/commerce/inventory/purchase-orders", access: INVENTORY, keywords: ["po", "procurement"] },
      { id: "inventory-goods-receipts", label: "Goods Receipts", mapping: "functional", to: "/commerce/inventory/goods-receipts", access: INVENTORY, keywords: ["grn", "receiving"] },
    ],
    secondary: [
      { id: "inventory-sku-stock", label: "SKU stock", to: "/commerce/inventory/stock", access: INVENTORY, keywords: ["stock levels"] },
      { id: "inventory-reservations", label: "Reservations", to: "/commerce/inventory/reservations", access: INVENTORY },
      { id: "inventory-cycle-counts", label: "Cycle counts", to: "/commerce/inventory/cycle-counts", access: INVENTORY, keywords: ["stocktake"] },
      { id: "inventory-alerts", label: "Stock alerts", to: "/commerce/inventory/alerts", access: INVENTORY, keywords: ["low stock"] },
    ],
  },
  {
    id: "marketing",
    label: "Marketing & Growth",
    icon: "megaphone",
    entries: [
      { id: "marketing-coupons", label: "Coupons", mapping: "functional", to: "/growth/promotions/coupons", access: PROMOTIONS, keywords: ["coupon", "voucher", "promo code"] },
      {
        id: "marketing-campaigns",
        label: "Campaigns",
        mapping: "functional",
        to: "/growth/promotions",
        access: PROMOTIONS,
        match: ["/growth/promotions/builder"],
        keywords: ["promotion", "campaign builder", "discount"],
      },
      { id: "marketing-flash", label: "Flash Sales", mapping: "functional", to: "/growth/promotions/flash", access: PROMOTIONS, keywords: ["flash"] },
      { id: "marketing-loyalty", label: "Loyalty & Rewards", mapping: "functional", to: "/growth/loyalty", access: LOYALTY, keywords: ["points", "store credit"] },
      { id: "marketing-gift-cards", label: "Gift Cards", mapping: "functional", to: "/growth/loyalty/gift-cards", access: LOYALTY },
      { id: "marketing-referrals", label: "Referrals", mapping: "functional", to: "/growth/loyalty/referrals", access: LOYALTY, keywords: ["referral"] },
      { id: "marketing-abandoned", label: "Abandoned Carts", mapping: "functional", to: "/growth/promotions/abandoned", access: LOYALTY, keywords: ["recovery"] },
      {
        id: "marketing-automations",
        label: "Automations",
        mapping: "missing",
        note: "/growth/promotions/automation is a promotion quote simulator and discount reversal tool, not marketing automation. It stays available as 'Promotion quote & reversal'.",
      },
    ],
    secondary: [
      { id: "marketing-quote", label: "Promotion quote & reversal", to: "/growth/promotions/automation", access: PROMOTIONS, keywords: ["simulator", "reverse discount"] },
      { id: "marketing-analytics-growth", label: "Promotion analytics", to: "/growth/promotions/analytics", access: PROMOTIONS, keywords: ["marketing"] },
    ],
  },
  {
    id: "cms",
    label: "Website & CMS",
    icon: "panels-top-left",
    entries: [
      {
        id: "cms-homepage",
        label: "Homepage Builder",
        mapping: "renamed",
        to: "/content/cms/homepage",
        access: CMS,
        keywords: ["home page"],
        note: "Homepage manager; editing opens the Visual Page Builder.",
      },
      { id: "cms-pages", label: "All Pages", mapping: "functional", to: "/content/cms", access: CMS, match: ["/content/cms/builder"], keywords: ["page", "landing"] },
      {
        id: "cms-visual",
        label: "Visual Page Builder",
        mapping: "context",
        to: "/content/cms/visual/:pageId",
        access: CMS,
        note: "Opened per page from All Pages or Homepage Builder; listed only while open.",
      },
      { id: "cms-global-sections", label: "Global Sections", mapping: "functional", to: "/content/cms/global-sections", access: CMS },
      { id: "cms-navigation", label: "Navigation & Footer", mapping: "functional", to: "/content/cms/navigation", access: CMS, keywords: ["menu", "header"] },
      { id: "cms-articles", label: "Blog & Articles", mapping: "functional", to: "/content/cms/articles", access: CMS, keywords: ["blog", "editorial", "journal"] },
      { id: "cms-forms", label: "Forms", mapping: "functional", to: "/content/cms/forms", access: CMS, keywords: ["submissions"] },
      { id: "cms-media", label: "Media Assets", mapping: "functional", to: "/content/cms/media", access: CMS, keywords: ["images"] },
      {
        id: "cms-publishing",
        label: "Publishing & Revisions",
        mapping: "renamed",
        to: "/content/cms/schedules",
        access: CMS,
        keywords: ["schedule", "publish"],
        note: "Publish schedules list. Page revisions (diff and restore) are inside the Visual Page Builder.",
      },
    ],
    secondary: [
      { id: "cms-section-builder", label: "Section builder", to: "/content/cms/builder", access: CMS, hidden: true },
    ],
  },
  {
    id: "ai",
    label: "AI Operations",
    icon: "brain-circuit",
    entries: [
      { id: "ai-dashboard", label: "AI Dashboard", mapping: "functional", to: "/ai", access: AI },
      { id: "ai-providers", label: "AI Providers", mapping: "functional", to: "/ai/providers", access: AI, keywords: ["model", "provider"] },
      {
        id: "ai-assistant",
        label: "AI Assistant",
        mapping: "renamed",
        to: "/ai/sessions",
        access: AI,
        keywords: ["conversations", "sessions", "chat"],
        note: "Review of storefront AI shopping-assistant conversations. There is no staff-facing assistant chat.",
      },
      { id: "ai-search", label: "AI Search Analytics", mapping: "functional", to: "/ai/search", access: AI, keywords: ["search"] },
      { id: "ai-recommendations", label: "AI Recommendations", mapping: "functional", to: "/ai/recommendations", access: AI },
      {
        id: "ai-forecasting",
        label: "Demand Forecasting",
        mapping: "functional",
        to: "/ai/forecasting",
        access: AI,
        keywords: ["forecast", "demand", "reorder", "stockout"],
        note: "Advisory SMA demand estimates from eligible sales — no auto PO or inventory mutation.",
      },
      {
        id: "ai-drafts",
        label: "AI Content Drafts",
        mapping: "renamed",
        to: "/ai/approvals?tab=catalog",
        access: AI,
        keywords: ["catalog drafts", "description"],
        note: "'Catalog AI drafts' tab of AI approvals (read-only; applied from the product editor).",
      },
      {
        id: "ai-approvals",
        label: "Approval Queue",
        mapping: "renamed",
        to: "/ai/approvals",
        access: AI,
        keywords: ["reply drafts", "approve"],
        note: "'Support reply drafts' tab of AI approvals.",
      },
      { id: "ai-usage", label: "AI Usage & Costs", mapping: "functional", to: "/ai/usage", access: AI, keywords: ["cost", "tokens", "budget"] },
      { id: "ai-incidents", label: "AI Incidents", mapping: "functional", to: "/ai/incidents", access: AI },
    ],
    secondary: [
      { id: "ai-evaluations", label: "AI quality evaluations", to: "/ai/evaluations", access: AI, keywords: ["eval"] },
    ],
  },
  {
    id: "analytics",
    label: "Analytics & Reports",
    icon: "chart-no-axes-combined",
    entries: [
      { id: "analytics-sales", label: "Sales Analytics", mapping: "functional", to: "/finance/analytics/sales", access: ANALYTICS, keywords: ["revenue", "gmv"] },
      { id: "analytics-products", label: "Product Performance", mapping: "functional", to: "/finance/analytics/products", access: ANALYTICS },
      { id: "analytics-customers", label: "Customer Analytics", mapping: "functional", to: "/finance/analytics/customers", access: ANALYTICS },
      { id: "analytics-marketing", label: "Marketing Analytics", mapping: "functional", to: "/finance/analytics/campaigns", access: ANALYTICS, keywords: ["campaign"] },
      { id: "analytics-ai", label: "AI Analytics", mapping: "functional", to: "/finance/analytics/ai", access: ANALYTICS },
      { id: "analytics-exports", label: "Export Reports", mapping: "functional", to: "/finance/analytics/exports", access: ANALYTICS, keywords: ["csv", "rollups"] },
    ],
    secondary: [
      { id: "analytics-overview", label: "Analytics overview", to: "/finance/analytics", access: ANALYTICS, keywords: ["reports"] },
    ],
  },
  {
    id: "finance",
    label: "Finance",
    icon: "wallet",
    entries: [
      { id: "finance-transactions", label: "Transactions", mapping: "functional", to: "/finance/transactions", access: FINANCE, keywords: ["payments", "gateway"] },
      {
        id: "finance-payments",
        label: "Payments",
        mapping: "merged",
        canonical: "finance-transactions",
        note: "The only payments list is the payment-transactions ledger (sub-navigation 'Payments'); payment attempts are per order in Order detail.",
      },
      { id: "finance-settlements", label: "Settlements", mapping: "functional", to: "/finance/settlements", access: FINANCE, keywords: ["payout"] },
      { id: "finance-invoices", label: "Invoices", mapping: "functional", to: "/finance/invoices", access: FINANCE },
      {
        id: "finance-refunds",
        label: "Refunds & Chargebacks",
        mapping: "renamed",
        to: "/finance/refunds",
        access: FINANCE,
        match: ["/finance/chargebacks"],
        keywords: ["refund", "chargeback", "dispute"],
        note: "Two read-only ledgers: Refunds (linked) and Chargebacks (/finance/chargebacks, also in search).",
      },
      { id: "finance-reconciliation", label: "Reconciliation", mapping: "functional", to: "/finance/reconciliation", access: FINANCE, keywords: ["bank", "cod"] },
      { id: "finance-receivables", label: "Receivables", mapping: "functional", to: "/finance/receivables", access: FINANCE, keywords: ["ar", "credit"] },
    ],
    secondary: [
      { id: "finance-dashboard", label: "Finance dashboard", to: "/finance", access: FINANCE },
      { id: "finance-chargebacks", label: "Chargebacks", to: "/finance/chargebacks", access: FINANCE, keywords: ["dispute"] },
      { id: "finance-credit-notes", label: "Credit notes", to: "/finance/credit-notes", access: FINANCE },
      { id: "finance-liabilities", label: "Liabilities", to: "/finance/liabilities", access: FINANCE },
      { id: "finance-profitability", label: "Profitability", to: "/finance/profitability", access: FINANCE, keywords: ["margin"] },
      { id: "finance-approvals", label: "Finance approvals", to: "/finance/approvals", access: FINANCE },
      { id: "finance-reports", label: "Finance reports & exports", to: "/finance/reports", access: FINANCE },
    ],
  },
  {
    id: "b2b",
    label: "B2B & Corporate",
    icon: "building-2",
    entries: [
      { id: "b2b-companies", label: "Companies", mapping: "functional", to: "/customers/b2b", access: B2B, keywords: ["corporate accounts", "credit limit"] },
      { id: "b2b-pricing", label: "Corporate Pricing", mapping: "functional", to: "/customers/b2b/pricing", access: B2B, keywords: ["price list", "contract"] },
      { id: "b2b-quotations", label: "Quotations", mapping: "functional", to: "/customers/b2b/quotations", access: B2B, keywords: ["quote"] },
      {
        id: "b2b-receivables",
        label: "Credit & Receivables",
        mapping: "shortcut",
        to: "/finance/receivables",
        access: FINANCE,
        canonical: "finance-receivables",
        note: "The legacy B2B receivables view (/customers/b2b/receivables) repeats the Finance summary and its API requires finance.view, so this entry links to the canonical Finance page.",
      },
    ],
    secondary: [
      { id: "b2b-rfqs", label: "RFQ inbox", to: "/customers/b2b/rfqs", access: B2B, keywords: ["rfq", "request for quotation"] },
      { id: "b2b-receivables-legacy", label: "B2B receivables overview", to: "/customers/b2b/receivables", access: FINANCE },
    ],
  },
  {
    id: "support",
    label: "Reviews & Support",
    icon: "message-square",
    entries: [
      { id: "support-reviews", label: "Product Reviews", mapping: "functional", to: "/content/reviews", access: CATALOG, keywords: ["review", "moderation", "ratings"] },
      {
        id: "support-review-reports",
        label: "Review Reports",
        mapping: "renamed",
        to: "/content/reviews/reporting",
        access: CATALOG,
        keywords: ["moderation log"],
        note: "Review moderation reporting (per-review moderation log). There is no customer abuse-report feature.",
      },
      { id: "support-tickets", label: "Support Tickets", mapping: "shortcut", to: "/customers/support", access: TICKETS, canonical: "customers-tickets" },
      {
        id: "support-messages",
        label: "Customer Messages",
        mapping: "renamed",
        to: "/customers/inbox",
        access: { allOf: ["tickets.manage"], anyOf: ["crm.view", "crm.manage"] },
        match: ["/customers/inbox/:conversationId"],
        keywords: ["inbox", "conversation", "whatsapp", "messenger", "chat"],
        note: "Omnichannel customer inbox.",
      },
    ],
    secondary: [
      { id: "support-review-analytics", label: "Review analytics", to: "/content/reviews/analytics", access: CATALOG },
    ],
  },
  {
    id: "seo",
    label: "SEO & Localization",
    icon: "globe",
    entries: [
      { id: "seo-dashboard", label: "SEO Dashboard", mapping: "renamed", to: "/content/cms/seo", access: CMS, keywords: ["seo"], note: "SEO operations page (audit KPIs and snippet preview)." },
      {
        id: "seo-metadata",
        label: "Metadata & Indexing",
        mapping: "renamed",
        to: "/content/cms/seo#metadata",
        access: CMS,
        keywords: ["meta title", "noindex", "audit"],
        note: "Metadata coverage audit section; per-page noindex is edited in the page builders.",
      },
      { id: "seo-redirects", label: "Redirects", mapping: "renamed", to: "/content/cms/seo#redirects", access: CMS, keywords: ["301", "redirect"], note: "Redirect manager section of the SEO page." },
      {
        id: "seo-sitemap",
        label: "Sitemap & Robots",
        mapping: "renamed",
        to: "/admin/settings#seo-indexing",
        access: SETTINGS,
        keywords: ["robots.txt", "sitemap"],
        note: "Robots policy and sitemap toggle in General settings ('Storefront SEO & indexing defaults').",
      },
      {
        id: "seo-languages",
        label: "Languages & Translations",
        mapping: "renamed",
        to: "/content/cms/localization",
        access: CMS,
        keywords: ["bangla", "locale", "translation"],
        note: "Per-locale (en/bn) inventory of CMS pages and articles; no translation editor.",
      },
    ],
    secondary: [],
  },
  {
    id: "staff",
    label: "Staff & Permissions",
    icon: "shield-check",
    entries: [
      { id: "staff-directory", label: "Staff Directory", mapping: "functional", to: "/admin/users", access: USERS, match: ["/admin/users/:userId"], keywords: ["staff", "employee"] },
      { id: "staff-invite", label: "Invite Staff", mapping: "functional", to: "/admin/users/invitations", access: USERS, keywords: ["invitation"] },
      { id: "staff-roles", label: "Roles", mapping: "functional", to: "/admin/users/rbac", access: USERS, keywords: ["rbac", "role"] },
      { id: "staff-matrix", label: "Permission Matrix", mapping: "functional", to: "/admin/users/matrix", access: USERS, keywords: ["permissions"] },
      { id: "staff-teams", label: "Teams", mapping: "functional", to: "/admin/users/teams", access: USERS, keywords: ["departments"] },
      { id: "staff-access-reviews", label: "Access Reviews", mapping: "functional", to: "/admin/users/access-reviews", access: USERS },
      { id: "staff-approval-policies", label: "Approval Policies", mapping: "functional", to: "/admin/users/approvals", access: USERS, keywords: ["dual control"] },
    ],
    secondary: [
      { id: "staff-effective", label: "Effective permissions preview", to: "/admin/users/preview", access: USERS, keywords: ["permissions"] },
      { id: "staff-sod", label: "Separation of duties", to: "/admin/users/sod", access: USERS, keywords: ["sod"] },
      { id: "staff-approval-queue", label: "Governance approval queue", to: "/admin/users/approval-queue", access: USERS, keywords: ["approvals"] },
    ],
  },
  {
    id: "notifications",
    label: "Notifications & Integrations",
    icon: "bell",
    entries: [
      { id: "notify-templates", label: "Notification Templates", mapping: "functional", to: "/admin/settings/notifications", access: SETTINGS, keywords: ["template", "email template"] },
      { id: "notify-logs", label: "Delivery Logs", mapping: "renamed", to: "/admin/settings/notifications#delivery-logs", access: SETTINGS, keywords: ["failures"], note: "Delivery and failure log section of the notifications page." },
      {
        id: "notify-channels",
        label: "Email / SMS / WhatsApp",
        mapping: "renamed",
        to: "/admin/settings/notifications#channels",
        access: SETTINGS,
        keywords: ["email", "sms", "whatsapp", "channel"],
        note: "Read-only channel readiness; provider keys stay in server env. Templates support mail, SMS, push and in-app (no WhatsApp templates).",
      },
      { id: "notify-webhooks", label: "Webhooks", mapping: "functional", to: "/admin/settings/webhooks", access: SETTINGS, keywords: ["webhook deliveries"] },
      { id: "notify-integrations", label: "Integrations", mapping: "functional", to: "/admin/settings/integrations", access: SETTINGS, keywords: ["event bus"] },
    ],
    secondary: [
      { id: "notify-credentials", label: "API credentials", to: "/admin/settings/credentials", access: SETTINGS, keywords: ["api key", "token"] },
    ],
  },
  {
    id: "system",
    label: "System & Settings",
    icon: "settings",
    entries: [
      { id: "system-store", label: "Store Profile", mapping: "renamed", to: "/admin/settings", access: SETTINGS, keywords: ["general settings", "contact"], note: "General settings (store profile section)." },
      {
        id: "system-commerce",
        label: "Commerce Settings",
        mapping: "renamed",
        to: "/admin/settings#commerce-defaults",
        access: SETTINGS,
        keywords: ["order defaults", "low stock", "invoice prefix"],
        note: "'Order & inventory defaults' section of General settings.",
      },
      {
        id: "system-payments",
        label: "Payment Settings",
        mapping: "functional",
        to: "/admin/settings/payments",
        access: SETTINGS,
        keywords: ["gateway", "cod", "sslcommerz", "bkash", "sandbox"],
        note: "Toggles COD/SSLCommerz/bKash availability; credentials remain server env only.",
      },
      {
        id: "system-tracking",
        label: "GA4 & Meta tracking",
        mapping: "functional",
        to: "/admin/settings/tracking",
        access: SETTINGS,
        keywords: ["ga4", "meta", "capi", "pixel", "consent", "analytics"],
        note: "Measurement readiness only; tokens stay in server env.",
      },
      {
        id: "system-fx",
        label: "Currency & FX",
        mapping: "functional",
        to: "/admin/settings/fx",
        access: SETTINGS,
        keywords: ["currency", "exchange", "fx", "usd", "eur", "gbp", "bdt"],
        note: "Display currencies and mock rates; settlement stays BDT. No FX secrets in UI.",
      },
      { id: "system-shipping", label: "Shipping Settings", mapping: "functional", to: "/admin/settings/shipping", access: SETTINGS, keywords: ["zones", "rates", "delivery"] },
      { id: "system-flags", label: "Feature Flags", mapping: "functional", to: "/admin/settings/flags", access: SETTINGS, keywords: ["flag", "toggle"] },
      {
        id: "system-security",
        label: "Security & Sessions",
        mapping: "renamed",
        to: "/admin/settings/security",
        access: SETTINGS_AREA,
        match: ["/admin/settings/sessions", "/admin/settings/security-events"],
        keywords: ["mfa", "2fa", "sessions", "devices"],
        note: "MFA page; Sessions & devices and Security events are related pages (search).",
      },
      { id: "system-audit", label: "Audit Logs", mapping: "functional", to: "/admin/settings/audit", access: any("audit.view"), keywords: ["audit trail"] },
      { id: "system-health", label: "System Health", mapping: "functional", to: "/admin/settings/health", access: SETTINGS, keywords: ["status", "queues"] },
      {
        id: "system-privacy",
        label: "Privacy & Retention",
        mapping: "renamed",
        to: "/admin/settings/privacy",
        access: SETTINGS,
        match: ["/admin/settings/retention"],
        keywords: ["consent", "gdpr", "retention"],
        note: "Privacy page; Data retention is a related page (search).",
      },
      { id: "system-history", label: "Configuration History", mapping: "functional", to: "/admin/settings/history", access: SETTINGS, keywords: ["revisions", "rollback"] },
    ],
    secondary: [
      { id: "system-sessions", label: "Sessions & devices", to: "/admin/settings/sessions", access: SECURITY },
      { id: "system-security-events", label: "Security events", to: "/admin/settings/security-events", access: SECURITY },
      { id: "system-retention", label: "Data retention", to: "/admin/settings/retention", access: SETTINGS },
      { id: "system-localization", label: "Locale, currency & timezone", to: "/admin/settings/localization", access: SETTINGS, keywords: ["currency", "timezone", "language"] },
    ],
  },
];

const RENDERED: ReadonlySet<NavMapping> = new Set(["functional", "renamed", "shortcut", "context"]);

export function isRenderable(entry: NavEntry): boolean {
  return RENDERED.has(entry.mapping) && Boolean(entry.to);
}

export function canAccess(access: NavAccess | undefined, permissions: ReadonlySet<string>): boolean {
  if (!access) return true;
  if (access.allOf?.some((p) => !permissions.has(p))) return false;
  if (access.anyOf && access.anyOf.length > 0 && !access.anyOf.some((p) => permissions.has(p))) return false;
  return true;
}

/** Groups and entries the user may see. Missing/merged entries never appear; empty groups are dropped. */
export function filterNavByPermissions(groups: NavGroup[], permissions: readonly string[]): NavGroup[] {
  const set = new Set(permissions);
  return groups
    .map((group) => ({
      ...group,
      entries: group.entries.filter((e) => isRenderable(e) && canAccess(e.access, set)),
      secondary: group.secondary.filter((s) => canAccess(s.access, set)),
    }))
    .filter((group) => group.entries.some((e) => e.mapping !== "context"));
}

type Target = { pathname: string; query: [string, string][]; hash: string };

export function parseTarget(to: string): Target {
  const url = new URL(to, "http://admin.local");
  return { pathname: url.pathname, query: [...url.searchParams.entries()], hash: url.hash };
}

type Location = { pathname: string; search?: string; hash?: string };

/** Static segments outrank params, so `/products/new` beats `/products/:productId`. */
function patternScore(pattern: string, pathname: string): number | null {
  const pat = pattern.split("/").filter(Boolean);
  const path = pathname.replace(/\/+$/, "").split("/").filter(Boolean);
  if (pat.length !== path.length) return null;
  let score = 1;
  for (let i = 0; i < pat.length; i += 1) {
    const segment = pat[i] ?? "";
    if (segment.startsWith(":")) {
      if (!path[i]) return null;
      score += 1;
    } else if (segment === path[i]) {
      score += 10;
    } else {
      return null;
    }
  }
  return score;
}

export type ActiveNav = { groupId: string; entryId: string | null; label: string } | null;

/**
 * Explicit route matching (no substring checks). Query/hash requirements on an entry's `to`
 * must be satisfied and add weight; entries win ties over secondary routes; shortcuts never own a route.
 */
export function resolveActiveNav(groups: NavGroup[], location: Location): ActiveNav {
  const params = new URLSearchParams(location.search ?? "");
  const hash = location.hash ?? "";
  const found: { best: { score: number; groupId: string; entryId: string | null; label: string } | null } = { best: null };

  const consider = (score: number, groupId: string, entryId: string | null, label: string) => {
    if (!found.best || score > found.best.score) found.best = { score, groupId, entryId, label };
  };

  for (const group of groups) {
    for (const entry of group.entries) {
      if (!entry.to || entry.mapping === "shortcut" || entry.mapping === "merged" || entry.mapping === "missing") continue;
      const target = parseTarget(entry.to);
      const extras = target.query.length + (target.hash ? 1 : 0);
      if (target.query.some(([k, v]) => params.get(k) !== v)) continue;
      if (target.hash && target.hash !== hash) continue;
      for (const pattern of [target.pathname, ...(entry.match ?? [])]) {
        const s = patternScore(pattern, location.pathname);
        if (s == null) continue;
        const own = pattern === target.pathname ? extras * 3 : 0;
        consider(s * 4 + own + 1, group.id, entry.id, entry.label);
      }
    }
    for (const route of group.secondary) {
      const s = patternScore(parseTarget(route.to).pathname, location.pathname);
      if (s != null) consider(s * 4, group.id, null, route.label);
    }
  }
  if (!found.best) return null;
  const { groupId, entryId, label } = found.best;
  return { groupId, entryId, label };
}

export type NavSearchResult = {
  id: string;
  label: string;
  groupId: string;
  groupLabel: string;
  to: string;
  secondary: boolean;
};

const normalise = (s: string) => s.toLowerCase().replace(/[°&/]/g, " ").replace(/\s+/g, " ").trim();

/** Searches visible groups only, so results never include unauthorised or unavailable destinations. */
export function searchNav(visibleGroups: NavGroup[], query: string, limit = 12): NavSearchResult[] {
  const q = normalise(query);
  if (!q) return [];
  const tokens = q.split(" ");
  const scored: { rank: number; order: number; result: NavSearchResult }[] = [];
  let order = 0;

  for (const group of visibleGroups) {
    const groupText = normalise(group.label);
    const candidates = [
      ...group.entries
        .filter((e) => e.mapping !== "shortcut" && e.mapping !== "context" && e.to)
        .map((e) => ({ id: e.id, label: e.label, to: e.to as string, keywords: e.keywords ?? [], secondary: false })),
      ...group.secondary
        .filter((s) => !s.hidden)
        .map((s) => ({ id: s.id, label: s.label, to: s.to, keywords: s.keywords ?? [], secondary: true })),
    ];
    for (const c of candidates) {
      order += 1;
      const label = normalise(c.label);
      const keywords = c.keywords.map(normalise).join(" ");
      const haystack = `${label} ${keywords} ${groupText}`;
      if (!tokens.every((t) => haystack.includes(t))) continue;
      const base = label.startsWith(q)
        ? 4
        : label.split(" ").some((w) => w.startsWith(q))
          ? 3.5
          : label.includes(q)
            ? 3
            : keywords.includes(q)
              ? 2
              : 1;
      const rank = base + (base > 1 && groupText.startsWith(q) ? 0.6 : 0) - (c.secondary ? 0.5 : 0);
      scored.push({
        rank,
        order,
        result: { id: c.id, label: c.label, groupId: group.id, groupLabel: group.label, to: c.to, secondary: c.secondary },
      });
    }
  }
  return scored
    .sort((a, b) => b.rank - a.rank || a.order - b.order)
    .slice(0, limit)
    .map((s) => s.result);
}
