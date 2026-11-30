# Checkpoint F1.4: Browser Acceptance

**Environment:**

- **Where:** `http://127.0.0.1:5174`, the Vite dev server for Admin, with the Laravel API on Laragon.
- **Account:** `admin@shopmind.local`, the seeded Admin.
- **Tooling:** the Cursor IDE browser. Viewports were set with CDP `Emulation.setDeviceMetricsOverride`. Console errors, alerts and forbidden screens were collected with `Page.addScriptToEvaluateOnNewDocument`.
- **Date:** 2026-11-19.

| # | Check | Result |
|---|---|---|
| 1 | All 17 groups render in the approved order with approved labels and icons | **Pass.** 17 group buttons in order. The sidebar is 272 px at 1440 px. |
| 2 | Every rendered submenu navigates to a real page | **Pass.** An SPA sweep clicked all 96 always-visible links: each landed on its target with a real `h1`, with 0 console errors, 0 error alerts and 0 "Permission required" screens. This proves navigation, not every workflow on each page (see the limitations in the final report). |
| 3 | Missing items are absent from clickable navigation | **Pass.** Live Sales, Quick Actions, Bulk Import / Export, Shipments & Tracking, Returns & Refunds, Customer Notes, Automations, Payment Settings and Shipping Settings are not rendered, and none of them come up in search. |
| 4 | Active state for each visited link | **Pass.** `aria-current="page"` was on exactly the clicked entry for all 96. The owning group was open and tinted. |
| 5 | Active state on detail and deep links after a full reload | **Pass:** <ul><li>`/commerce/catalog/products/1` and `/1/view` → All Products</li><li>attribute values page → Attributes & Values</li><li>`/content/cms/visual/4` → Visual Page Builder (context entry shown)</li><li>`/customers/1` → Customer 360°</li><li>order `ORD-POS-20261118-31BYOC` → All Orders</li><li>`/admin/users/3` → Staff Directory</li></ul> |
| 6 | Filtered and section entries | **Pass:** <ul><li>Pending Orders and Fulfillment keep their filters, and switching from All Orders resets the table.</li><li>`/admin/settings#seo-indexing` and `/content/cms/seo#metadata` scroll the section to 96 px from the top after the data loads.</li><li>`?tab=catalog` opens AI Content Drafts; switching tabs highlights Approval Queue.</li></ul> |
| 7 | Accordion | **Pass.** Clicking expands and collapses (`aria-expanded`). Open groups persist across navigation. After resetting the session, only the active group auto-opens. |
| 8 | Collapse and expand | **Pass.** 272 px → 72 px, and the collapsed state survives a reload. The top-bar toggle label switches between "Collapse sidebar" and "Expand sidebar". |
| 9 | Collapsed tooltips | **Pass.** A `role="tooltip"` appears on hover or focus, 10 px to the right and vertically centred. Clicking a group icon expands the sidebar to 272 px with that group open. |
| 10 | Menu search | **Pass:** <ul><li>"product" → All Products first</li><li>"coupon" → Coupons</li><li>"attribute" → Attributes & Values</li><li>"payment" → Transactions</li><li>"receipt" → Sales History</li><li>"shipping" → no results</li><li>Enter opens the first result; Escape clears the query.</li></ul> |
| 11 | Ctrl+K palette | **Pass.** Same results, ↑/↓/Enter work, and the palette closes on navigation. |
| 12 | Top bar has only functional controls | **Pass.** It has the drawer and collapse toggles, the section trail (1280 px and up), search, notifications and profile. |
| 13 | Responsive desktop widths: 1920, 1440, 1280, 1024 | **Pass.** Inline 272 px sidebar with no horizontal overflow. The trail shows only from 1280 px. The collapse toggle is visible and the drawer button hidden. |
| 14 | Responsive drawer widths: 768, 390, 360 | **Pass, after fixes.** See the drawer details below the table. Two defects were found and fixed: the collapse toggle showing at 768 px, and the first tap failing at 360 px (see `checkpoint-f1-4-responsive.md`). |
| 15 | Earlier checkpoint flows still reachable | **Pass.** F1.2 attribute values, the F1.3 POS terminal, Sales History, Returns and Shifts, and the F1.1 product editor and view all load from the new menu. Held Carts on a live register was not browser-verified (see the next row). |
| 16 | Held Carts entry | **Partial.** The dev database has no open cashier shift, so the terminal shows the start-shift panel and the held-carts dialog can't open. I didn't open a cash shift in dev data. The deep-link behaviour is covered by the unit test `posTerminal.test.tsx` ("opens the existing held-carts dialog from the sidebar deep link (?panel=held)"). |
| 17 | RBAC filtering and unauthorised URLs as a non-Admin | **Not done in the browser.** No non-Admin account with known credentials exists, and I didn't reset passwords or create staff accounts. Covered by unit tests (Support permission set, both-permission rule, empty set, search filtering, `RequirePermission` direct-URL state) and the backend feature tests (193 passing). |

**Drawer details for check 14:**

- `role="dialog"`, `aria-modal`, 272 px wide with an overlay.
- Focus moves to search, the body scroll is locked, and Tab and Shift+Tab wrap.
- Escape, the overlay and navigation close it.
- No internal or page overflow.
- It closes automatically when the viewport grows to 1024 px or wider.

## Manual re-check steps

1. Run `cd admin && npm run dev`, open `http://127.0.0.1:5174` and sign in as `admin@shopmind.local` / `Password1` (dev seed).
2. Open `http://127.0.0.1:5174/commerce/catalog/attributes`. Expect "Products & Catalog" open, with "Attributes & Values" highlighted.
3. Type "coupon" in "Search menu…" and press Enter. Expect `/growth/promotions/coupons`.
4. Click "Collapse sidebar" in the top bar and reload. Expect the 72 px icon rail. Hover over the wallet icon to see a "Finance" tooltip.
5. Narrow the window below 1024 px and click "Open navigation". Expect the drawer with focus in search. Escape closes it.
6. Open `http://127.0.0.1:5174/content/cms/seo#redirects`. Expect the Redirects section at the top, with "SEO & Localization › Redirects" active.
