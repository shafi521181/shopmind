# Checkpoint F1.4: Menu Structure & Behaviour

## Groups (approved order, labels and icons)

| # | Group | Icon (inline SVG, Lucide shape) | Submenus | Rendered for Admin |
|---|---|---|---|---|
| 01 | Dashboard | LayoutDashboard | 3 | 1 |
| 02 | Point of Sale (POS) | Monitor | 6 | 5 |
| 03 | Products & Catalog | Package | 8 | 7 |
| 04 | Orders & Fulfillment | ShoppingCart | 5 | 3 |
| 05 | Customers & CRM | Users | 5 | 3 + Customer 360° (context) |
| 06 | Inventory & Procurement | Warehouse | 8 | 8 |
| 07 | Marketing & Growth | Megaphone | 8 | 7 |
| 08 | Website & CMS | PanelsTopLeft | 9 | 8 + Visual Page Builder (context) |
| 09 | AI Operations | BrainCircuit | 9 | 9 |
| 10 | Analytics & Reports | ChartNoAxesCombined | 6 | 6 |
| 11 | Finance | Wallet | 7 | 6 |
| 12 | B2B & Corporate | Building2 | 4 | 4 |
| 13 | Reviews & Support | MessageSquare | 4 | 4 |
| 14 | SEO & Localization | Globe | 5 | 5 |
| 15 | Staff & Permissions | ShieldCheck | 7 | 7 |
| 16 | Notifications & Integrations | Bell | 5 | 5 |
| 17 | System & Settings | Settings | 10 | 8 |
| | **Total** | | **109** | **96 + 2 context** |

The labels match the approved text. Groups render in title case in Manrope, consistent with the existing M2 design system.

## Sidebar anatomy (expanded, 272 px)

1. Brand row: the "ShopMind AI / Operations" link to `/`, then the collapse button (desktop) or close button (drawer).
2. "Search menu…" input (`type="search"`, with the accessible label "Search menu").
3. Scrollable group list. Each group is a button with an icon, a label and a chevron. It has `aria-expanded` and `aria-controls`, pointing at its submenu list.
4. Submenu links. The active link has `aria-current="page"`, a brand-tinted surface and brand text. The active group's button is also tinted.
5. Account row: the signed-in staff name and role label. This is a display only; sign-out stays in the profile menu.

## Accordion

- Several groups may be open at once. Open groups persist for the tab in `sessionStorage`.
- The group that owns the current route opens automatically each time the active group changes. It doesn't re-open on every render, so a user can close it.
- Context entries (Customer 360°, Visual Page Builder) appear in their group only while that page is open.

## Active state

The active state is resolved by `resolveActiveNav` (explicit segment matching; see the architecture doc). Examples from the 26 unit cases:

| URL | Active |
|---|---|
| `/commerce/catalog/products/new` | Add Product (not All Products) |
| `/commerce/catalog/products/42/view` | All Products |
| `/commerce/catalog/attributes/7/values` | Attributes & Values |
| `/commerce/orders?orders_status=placed&orders_page=2` | Pending Orders |
| `/commerce/orders?orders_status=paid` | All Orders |
| `/customers/inbox/9` | Customer Messages (Reviews & Support) |
| `/content/reviews` | Reviews & Support › Product Reviews (not the Catalog shortcut) |
| `/content/cms/seo#redirects` | Redirects |
| `/admin/settings#seo-indexing` | Sitemap & Robots |
| `/ai/approvals?tab=catalog` | AI Content Drafts |
| `/inventory/cycle-counts` (secondary) | The Inventory group is highlighted; no entry is |
| `/commerce/catalog-legacy` | nothing (no substring matching) |

## Collapsed mode (72 px)

- Only group icons are shown, as buttons whose `aria-label` is the group name.
- Hover or focus shows a `role="tooltip"` element. It uses fixed positioning, sits 10 px to the right and is vertically centred, at z-index `--z-nav-tooltip`.
- Clicking a group icon expands the sidebar and opens that group. The search icon expands the sidebar and focuses the search input.
- The collapsed state persists in `localStorage`. It's toggled from the sidebar button or the top-bar "Collapse sidebar / Expand sidebar" button (`aria-expanded`).

## Search

The sidebar search and the Ctrl+K palette share `searchNav`.

- **What it searches:** permission-filtered groups only. Entries match on label, keywords and group label, and every typed word must match.
- **Ranking:**
  1. label prefix;
  2. word prefix;
  3. label contains;
  4. keyword;
  5. group only.

  A small boost applies when the group label starts with the query. Secondary routes rank slightly lower.
- **Excluded from results:** missing, merged, shortcut, context and hidden secondary routes. Each result appears once and points to its canonical entry.
- **Keyboard:**
  - In the sidebar, Enter opens the first result and Escape clears the query.
  - In the palette, ↑/↓ move the selection, Enter opens it and Escape closes the palette.
- **Live results:**

  | Query | Result |
  |---|---|
  | "product" | All Products first; Product Performance is also listed. |
  | "coupon" | Coupons |
  | "attribute" | Attributes & Values |
  | "payment" | Transactions |
  | "receipt" | Sales History |
  | "shipping" | No results (Shipping Settings is missing). |

## Top navigation

The bar has only functional controls:

- drawer button (below 1024 px);
- collapse toggle (1024 px and up);
- "Current section" trail (1280 px and up), showing the group link › active label;
- "Search admin pages…" (opens the palette);
- notifications bell (existing data);
- profile menu with role and sign out.

No decorative controls were added.
