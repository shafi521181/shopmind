import { describe, expect, it } from "vitest";
import routesSource from "@/routes/index.tsx?raw";
import {
  canAccess,
  filterNavByPermissions,
  navigationGroups,
  parseTarget,
  resolveActiveNav,
  searchNav,
  type NavGroup,
} from "@/config/navigation";

const APPROVED: [string, string, string[]][] = [
  ["Dashboard", "layout-dashboard", ["Executive Overview", "Live Sales", "Quick Actions"]],
  ["Point of Sale (POS)", "monitor", ["New Sale", "Sales History", "Held Carts", "POS Returns", "Cashier Shifts", "Receipts"]],
  [
    "Products & Catalog",
    "package",
    ["All Products", "Add Product", "Categories", "Brands", "Attributes & Values", "Product Reviews", "Bulk Import / Export", "Media Library"],
  ],
  ["Orders & Fulfillment", "shopping-cart", ["All Orders", "Pending Orders", "Fulfillment", "Shipments & Tracking", "Returns & Refunds"]],
  ["Customers & CRM", "users", ["All Customers", "Customer 360°", "Customer Segments", "Customer Notes", "Support Tickets"]],
  [
    "Inventory & Procurement",
    "warehouse",
    ["Stock Overview", "Stock Movements", "Adjustments", "Warehouses", "Stock Transfers", "Suppliers", "Purchase Orders", "Goods Receipts"],
  ],
  [
    "Marketing & Growth",
    "megaphone",
    ["Coupons", "Campaigns", "Flash Sales", "Loyalty & Rewards", "Gift Cards", "Referrals", "Abandoned Carts", "Automations"],
  ],
  [
    "Website & CMS",
    "panels-top-left",
    [
      "Homepage Builder",
      "All Pages",
      "Visual Page Builder",
      "Global Sections",
      "Navigation & Footer",
      "Blog & Articles",
      "Forms",
      "Media Assets",
      "Publishing & Revisions",
    ],
  ],
  [
    "AI Operations",
    "brain-circuit",
    [
      "AI Dashboard",
      "AI Providers",
      "AI Assistant",
      "AI Search Analytics",
      "AI Recommendations",
      "AI Content Drafts",
      "Approval Queue",
      "AI Usage & Costs",
      "AI Incidents",
    ],
  ],
  [
    "Analytics & Reports",
    "chart-no-axes-combined",
    ["Sales Analytics", "Product Performance", "Customer Analytics", "Marketing Analytics", "AI Analytics", "Export Reports"],
  ],
  [
    "Finance",
    "wallet",
    ["Transactions", "Payments", "Settlements", "Invoices", "Refunds & Chargebacks", "Reconciliation", "Receivables"],
  ],
  ["B2B & Corporate", "building-2", ["Companies", "Corporate Pricing", "Quotations", "Credit & Receivables"]],
  ["Reviews & Support", "message-square", ["Product Reviews", "Review Reports", "Support Tickets", "Customer Messages"]],
  ["SEO & Localization", "globe", ["SEO Dashboard", "Metadata & Indexing", "Redirects", "Sitemap & Robots", "Languages & Translations"]],
  [
    "Staff & Permissions",
    "shield-check",
    ["Staff Directory", "Invite Staff", "Roles", "Permission Matrix", "Teams", "Access Reviews", "Approval Policies"],
  ],
  [
    "Notifications & Integrations",
    "bell",
    ["Notification Templates", "Delivery Logs", "Email / SMS / WhatsApp", "Webhooks", "Integrations"],
  ],
  [
    "System & Settings",
    "settings",
    [
      "Store Profile",
      "Commerce Settings",
      "Payment Settings",
      "Shipping Settings",
      "Feature Flags",
      "Security & Sessions",
      "Audit Logs",
      "System Health",
      "Privacy & Retention",
      "Configuration History",
    ],
  ],
];

/** Effective permissions of the built-in roles (backend `StaffRole`). */
const ALL_PERMISSIONS = [
  ...new Set(
    navigationGroups.flatMap((g) => [
      ...g.entries.flatMap((e) => [...(e.access?.anyOf ?? []), ...(e.access?.allOf ?? [])]),
      ...g.secondary.flatMap((s) => [...(s.access.anyOf ?? []), ...(s.access.allOf ?? [])]),
    ]),
  ),
  "users.suspend",
  "analytics.export",
];
const SUPPORT = [
  "admin.access",
  "users.view",
  "orders.manage",
  "crm.view",
  "tickets.manage",
  "kb.manage",
  "ai.view",
  "cms.view",
  "b2b.view",
  "pos.operate",
  "analytics.view",
];

const entryIds = (groups: NavGroup[]) => groups.flatMap((g) => g.entries.map((e) => e.id));
const active = (pathname: string, search = "", hash = "") => resolveActiveNav(navigationGroups, { pathname, search, hash });

/** Leaf (page) routes flattened from the routes module source (one `<Route>` per line). */
function declaredRoutes(): string[] {
  const stack: string[] = [];
  const out: string[] = [];
  const join = (parts: string[]) => `/${parts.filter(Boolean).join("/")}`.replace(/\/+/g, "/");
  for (const raw of routesSource.split("\n")) {
    const line = raw.trim();
    if (line.startsWith("</Route>")) {
      stack.pop();
      continue;
    }
    if (!line.startsWith("<Route")) continue;
    const path = /\bpath="([^"]*)"/.exec(line)?.[1] ?? "";
    const selfClosing = line.endsWith("/>");
    const full = join([...stack, path]);
    if (selfClosing && path !== "*" && path !== "/login" && (path || /\bindex\b/.test(line))) out.push(full);
    if (!selfClosing) stack.push(path);
  }
  return out;
}

const sample = (pattern: string) => pattern.replace(/:[A-Za-z]+/g, "ORD-1001");

describe("approved 17-group navigation config", () => {
  it("has the 17 approved groups in order with the approved icons", () => {
    expect(navigationGroups.map((g) => g.label)).toEqual(APPROVED.map(([label]) => label));
    expect(navigationGroups.map((g) => g.icon)).toEqual(APPROVED.map(([, icon]) => icon));
  });

  it("has every approved submenu label, verbatim and in order (109 total)", () => {
    navigationGroups.forEach((group, i) => {
      expect(group.entries.map((e) => e.label)).toEqual(APPROVED[i]?.[2]);
    });
    expect(navigationGroups.flatMap((g) => g.entries)).toHaveLength(109);
    expect(new Set(entryIds(navigationGroups)).size).toBe(109);
  });

  it("classifies every entry honestly: gaps carry notes and no clickable target", () => {
    for (const entry of navigationGroups.flatMap((g) => g.entries)) {
      if (entry.mapping === "missing" || entry.mapping === "merged") {
        expect(entry.to, entry.id).toBeUndefined();
        expect(entry.note, entry.id).toBeTruthy();
      } else {
        expect(entry.to, entry.id).toBeTruthy();
        expect(entry.access?.anyOf?.length || entry.access?.allOf?.length, entry.id).toBeTruthy();
      }
      if (entry.mapping === "renamed") expect(entry.note || entry.keywords?.length, entry.id).toBeTruthy();
    }
    const missing = navigationGroups.flatMap((g) => g.entries).filter((e) => e.mapping === "missing").map((e) => e.id);
    expect(missing).toEqual([
      "dashboard-live-sales",
      "dashboard-quick-actions",
      "catalog-bulk",
      "orders-shipments",
      "orders-returns",
      "customers-notes",
      "marketing-automations",
    ]);
  });

  it("points shortcuts and merged entries at an existing canonical entry", () => {
    const ids = new Set(entryIds(navigationGroups));
    const linked = navigationGroups.flatMap((g) => g.entries).filter((e) => e.mapping === "shortcut" || e.mapping === "merged");
    expect(linked.map((e) => e.id).sort()).toEqual(
      ["b2b-receivables", "catalog-reviews", "finance-payments", "pos-receipts", "support-tickets"].sort(),
    );
    for (const e of linked) expect(ids.has(e.canonical ?? ""), e.id).toBe(true);
    const all = navigationGroups.flatMap((g) => g.entries);
    for (const e of linked.filter((x) => x.mapping === "shortcut")) {
      expect(e.to).toBe(all.find((c) => c.id === e.canonical)?.to);
    }
  });

  it("never sends two different non-shortcut labels to the same destination", () => {
    const seen = new Map<string, string>();
    for (const e of navigationGroups.flatMap((g) => g.entries)) {
      if (!e.to || e.mapping === "shortcut") continue;
      expect(seen.get(e.to), `${e.id} duplicates ${seen.get(e.to)}`).toBeUndefined();
      seen.set(e.to, e.id);
    }
  });
});

describe("route mapping and deep-link compatibility", () => {
  const routes = declaredRoutes();

  it("parses the existing route table (126 staff routes preserved)", () => {
    expect(routes).toHaveLength(126);
    for (const legacy of [
      "/",
      "/commerce/catalog/products/:productId",
      "/commerce/catalog/attributes/:attributeId/values",
      "/commerce/pos/checkout",
      "/customers/:customerId",
      "/content/cms/visual/:pageId",
      "/growth/promotions/automation",
      "/customers/b2b/receivables",
      "/admin/settings/integrations",
      "/admin/settings/shipping",
      "/admin/settings/payments",
    ]) {
      expect(routes).toContain(legacy);
    }
  });

  it("only targets declared routes", () => {
    const declared = new Set(routes);
    for (const group of navigationGroups) {
      for (const entry of group.entries) {
        for (const p of [entry.to, ...(entry.match ?? [])].filter(Boolean) as string[]) {
          expect(declared.has(parseTarget(p).pathname), `${entry.id} → ${p}`).toBe(true);
        }
      }
      for (const s of group.secondary) expect(declared.has(parseTarget(s.to).pathname), s.id).toBe(true);
    }
  });

  it(
    "assigns every existing route to exactly one owning group",
    () => {
      for (const route of routes) {
        const path = sample(route);
        const hit = active(path);
        if (hit == null) {
          throw new Error(`No owning group for route ${route} (sampled ${path})`);
        }
      }
      expect(active("/admin/settings/payments")).toMatchObject({
        groupId: "system",
        entryId: "system-payments",
      });
    },
    30000,
  );
});

describe("active-state resolution", () => {
  it.each([
    ["/", "", "", "dashboard", "dashboard-overview"],
    ["/commerce/catalog/products/new", "", "", "catalog", "catalog-add-product"],
    ["/commerce/catalog/products/42", "", "", "catalog", "catalog-products"],
    ["/commerce/catalog/products/42/view", "", "", "catalog", "catalog-products"],
    ["/commerce/catalog/attributes/7/values", "", "", "catalog", "catalog-attributes"],
    ["/commerce/pos/checkout", "", "", "pos", "pos-new-sale"],
    ["/commerce/pos/checkout", "?panel=held", "", "pos", "pos-held-carts"],
    ["/commerce/orders", "?orders_status=placed&orders_page=2", "", "orders", "orders-pending"],
    ["/commerce/orders", "?orders_status=paid", "", "orders", "orders-all"],
    ["/commerce/orders/ORD-1001", "", "", "orders", "orders-all"],
    ["/customers/segments", "", "", "customers", "customers-segments"],
    ["/customers/123", "", "", "customers", "customers-360"],
    ["/customers/inbox/9", "", "", "support", "support-messages"],
    ["/customers/support/12", "", "", "customers", "customers-tickets"],
    ["/content/reviews", "", "", "support", "support-reviews"],
    ["/content/cms/visual/5", "", "", "cms", "cms-visual"],
    ["/content/cms/builder", "?page=5", "", "cms", "cms-pages"],
    ["/content/cms/seo", "", "#redirects", "seo", "seo-redirects"],
    ["/admin/settings", "", "#seo-indexing", "seo", "seo-sitemap"],
    ["/admin/settings", "", "", "system", "system-store"],
    ["/ai/approvals", "?tab=catalog", "", "ai", "ai-drafts"],
    ["/ai/approvals", "", "", "ai", "ai-approvals"],
    ["/finance/chargebacks", "", "", "finance", "finance-refunds"],
    ["/finance/receivables", "", "", "finance", "finance-receivables"],
    ["/admin/settings/security-events", "", "", "system", "system-security"],
    ["/admin/users/42", "", "", "staff", "staff-directory"],
  ])("%s%s%s → %s / %s", (pathname, search, hash, groupId, entryId) => {
    expect(active(pathname, search, hash)).toMatchObject({ groupId, entryId });
  });

  it("highlights the owning group (no entry) for secondary routes", () => {
    expect(active("/commerce/inventory/cycle-counts")).toMatchObject({ groupId: "inventory", entryId: null, label: "Cycle counts" });
    expect(active("/growth/promotions/automation")).toMatchObject({ groupId: "marketing", entryId: null });
  });

  it("does not use substring matching", () => {
    expect(active("/commerce/catalog-legacy")).toBeNull();
    expect(active("/financex")).toBeNull();
  });
});

describe("RBAC filtering (UX only — backend still enforces)", () => {
  it("shows all 17 groups to an Admin", () => {
    expect(filterNavByPermissions(navigationGroups, ALL_PERMISSIONS)).toHaveLength(17);
  });

  it("hides unauthorised items and empty groups for Support", () => {
    const groups = filterNavByPermissions(navigationGroups, SUPPORT);
    expect(groups.map((g) => g.id)).toEqual([
      "dashboard",
      "pos",
      "orders",
      "customers",
      "cms",
      "ai",
      "analytics",
      "b2b",
      "support",
      "seo",
      "staff",
    ]);
    const ids = entryIds(groups);
    expect(ids).not.toContain("pos-returns");
    expect(ids).not.toContain("b2b-receivables");
    expect(ids).not.toContain("seo-sitemap");
    expect(ids).not.toContain("support-reviews");
    expect(ids).toContain("support-messages");
    expect(ids).not.toContain("dashboard-live-sales");
  });

  it("requires both tickets.manage and CRM access for Customer Messages", () => {
    const messages = navigationGroups.flatMap((g) => g.entries).find((e) => e.id === "support-messages");
    expect(canAccess(messages?.access, new Set(["tickets.manage"]))).toBe(false);
    expect(canAccess(messages?.access, new Set(["crm.view"]))).toBe(false);
    expect(canAccess(messages?.access, new Set(["tickets.manage", "crm.manage"]))).toBe(true);
  });

  it("shows nothing without staff permissions", () => {
    expect(filterNavByPermissions(navigationGroups, [])).toEqual([]);
  });
});

describe("menu search", () => {
  const admin = filterNavByPermissions(navigationGroups, ALL_PERMISSIONS);

  it("finds entries by label, keyword and group", () => {
    expect(searchNav(admin, "coupon")[0]).toMatchObject({ id: "marketing-coupons", groupLabel: "Marketing & Growth" });
    expect(searchNav(admin, "attribute")[0]).toMatchObject({ id: "catalog-attributes", groupLabel: "Products & Catalog" });
    expect(searchNav(admin, "product")[0]).toMatchObject({ id: "catalog-products", groupLabel: "Products & Catalog" });
    expect(searchNav(admin, "product").map((r) => r.id)).toContain("analytics-products");
    expect(searchNav(admin, "payment").map((r) => r.id)).toContain("finance-transactions");
    expect(searchNav(admin, "receipt").map((r) => r.id)).toContain("pos-sales-history");
    expect(searchNav(admin, "cycle").map((r) => r.id)).toContain("inventory-cycle-counts");
  });

  it("excludes missing, merged, shortcut and context entries", () => {
    const ids = searchNav(admin, "a", 500).map((r) => r.id);
    for (const id of ["dashboard-live-sales", "pos-receipts", "catalog-reviews", "customers-360", "cms-visual"]) {
      expect(ids).not.toContain(id);
    }
  });

  it("respects permissions", () => {
    const support = filterNavByPermissions(navigationGroups, SUPPORT);
    expect(searchNav(support, "coupon")).toEqual([]);
    expect(searchNav(support, "ticket").map((r) => r.id)).toContain("customers-tickets");
  });
});
