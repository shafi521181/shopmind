# Checkpoint F1.4: Final Report (Enterprise Admin Sidebar & Navigation)

**Date:** 2026-11-19
**Deploy:** none. **Commits:** none (not requested). **Backend changes:** none. **New dependencies:** none. **Database:** untouched (no migrations, no data created).

Detail docs:

- `checkpoint-f1-4-navigation-architecture.md`
- `checkpoint-f1-4-route-mapping.md`
- `checkpoint-f1-4-menu-structure.md`
- `checkpoint-f1-4-rbac-navigation.md`
- `checkpoint-f1-4-responsive.md`
- `checkpoint-f1-4-browser-tests.md`

## 1. Routes audited

There are 124 staff leaf routes in `admin/src/routes/index.tsx`, plus `/login` and `*`.

- None were removed or renamed.
- Every route belongs to exactly one group (unit-tested).
- Routes without their own sidebar entry are either secondary routes (searchable, they highlight their group) or context and detail pages (they highlight the entry they belong to).

## 2. Groups

All 17 groups are implemented in the approved order, with the approved labels and icons (inline SVG, Lucide shapes).

## 3. Submenus mapped to functional routes

100 of the 109 approved submenus point to working pages:

| Mapping | Count | Meaning |
|---|---|---|
| functional | 70 | Same workflow, same route. |
| renamed | 23 | Existing equivalent under another name: a filtered view, tab or page section. |
| context | 2 | Customer 360° and Visual Page Builder. |
| shortcut | 3 | Product Reviews (Catalog), Support Tickets (Reviews & Support), Credit & Receivables (B2B). |
| merged | 2 | Receipts → Sales History; Payments → Transactions. |

That makes 98 rendered entries: 96 always visible plus 2 context entries.

## 4. Missing

There are **9** missing submenus. They are not rendered, not searchable, and have no placeholder pages:

- Live Sales
- Quick Actions
- Bulk Import / Export
- Shipments & Tracking
- Returns & Refunds
- Customer Notes
- Automations
- Payment Settings
- Shipping Settings

## 5. Broken

**1 found, fixed.** The B2B receivables view was offered to `b2b.view` users, but its API requires `finance.view`. The page now checks `finance.view`, and the menu entry links to the canonical Finance › Receivables page with that access.

During QA I also found and fixed two navigation defects:

- the collapse toggle was visible at 768 px;
- the drawer's first tap failed at 360 px.

## 6. Duplicates

- **Canonical shortcuts (3):** they link to the owning entry, never take active state, and are excluded from search.
- **Merged labels (2):** not rendered.
- **No duplicate destinations:** no two rendered non-shortcut entries share a destination (unit-tested).

## 7. Active state

`resolveActiveNav` uses explicit segment matching, with static segments outranking params, plus query and hash requirements. There's no substring matching.

- 26 unit cases cover detail routes, new vs `:id`, filtered views, hashes, tabs, secondary routes and negative cases.
- In the browser, all 96 links showed the correct `aria-current`, and the reload deep links were correct.

## 8. Search

The sidebar search and the Ctrl+K palette share `searchNav`:

- it searches only the permission-filtered menu;
- it matches label, keywords and group;
- it uses ranked prefix matching and keyboard navigation.

Missing, merged, shortcut and context entries are excluded. Verified in unit tests and the browser.

## 9. RBAC

Navigation uses existing permission keys only, and nothing checks role names. Customer Messages needs `tickets.manage` and CRM access, matching its API.

Unauthorised areas are protected three ways:

- they're hidden from the sidebar and search;
- layouts' `RequirePermission` blocks direct URLs;
- the backend `staff:*` middleware still returns 403.

Verified by unit tests (Admin sees 17 groups, Support sees 11, an empty permission set sees nothing) and backend feature tests. **Not browser-tested as a non-Admin** (no account with known credentials; see the RBAC doc).

## 10. Mobile

Below 1024 px a modal drawer is used: `role="dialog"`, focus trap, Escape and overlay close, body lock, focus restore. It doesn't close on table URL syncs and closes itself when the viewport reaches 1024 px. Verified at 768, 390 and 360 px with no horizontal overflow. Desktop was verified at 1920, 1440, 1280 and 1024 px.

## 11. Bundle, before and after

From `npm run build`; gzip measured with .NET GZip for a like-for-like comparison.

| | Before (legacy shell) | After (F1.4) |
|---|---|---|
| Initial JS on `/login` | 279.61 kB entry + 49.2 kB `jsx-runtime` chunk = **328,869 B raw / 99,403 B gzip** | 307.76 kB entry = **307,751 B raw / 93,213 B gzip** |
| Shell chunk (authenticated only) | inside the entry | `AdminShell` **46.31 kB / 13.00 kB gzip** (Vite) |
| CSS | 55.92 kB | 56.69 kB |

The login entry got smaller because `AdminShell` is now lazy-loaded. It's preloaded while auth resolves, so there's no extra wait after sign-in. Authenticated pages load about +25 kB raw / about +6.7 kB gzip more JS than before. That extra comes from the larger menu config, the search and the active-state code.

## 12. Files

**New**

- `admin/src/hooks/useAdminNav.ts`
- `admin/src/hooks/useHashScroll.ts`
- `admin/src/components/shell/Sidebar.test.tsx`
- `admin/src/components/auth/RequirePermission.test.tsx`
- the 7 `docs/admin/checkpoint-f1-4-*.md` docs

**Rewritten**

- `admin/src/config/navigation.ts`
- `admin/src/config/navigation.test.ts`
- `admin/src/components/shell/Sidebar.tsx`
- `admin/src/components/shell/TopNav.tsx`

**Modified**

| File | Change |
|---|---|
| `admin/src/components/shell/CommandPalette.tsx` | Uses `searchNav`, keyboard navigation. |
| `admin/src/components/admin/icons.tsx` | 17 group icons, `NavIcon`, panel and close icons. |
| `admin/src/context/UiContext.tsx` | Persisted collapsed state. |
| `admin/src/layouts/AdminShell.tsx` | Removed the forced collapse below 768 px. |
| `admin/src/styles/tokens.css` | Sidebar widths, `--z-nav-tooltip`. |
| `admin/src/routes/index.tsx` | Lazy `AdminShell`, same-path remount key. |
| `admin/src/features/cms/SeoPage.tsx` | `#metadata`, `#redirects`. |
| `admin/src/features/admin/SystemSettingsPages.tsx` | Settings and notification section anchors. |
| `admin/src/features/ai/AiApprovalsPage.tsx` | `?tab=catalog`. |
| `admin/src/features/pos/terminal/PosTerminalPage.tsx` | `?panel=held`. |
| `admin/src/features/pos/terminal/posTerminal.test.tsx` | Test for `?panel=held`. |
| `admin/src/features/b2b/ReceivablesPage.tsx` | Checks `finance.view`. |
| `docs/admin/checkpoint-m2-admin-shell.md`, `docs/admin/checkpoint-m8-route-coverage.md` | Pointers to F1.4. |

No business logic, API, model or permission changes were made.

## 13. Tests

| Command | Result |
|---|---|
| `admin: npx vitest run` | **33 files, 129 tests passed** |
| `admin: npx tsc -b --noEmit` | exit 0 |
| `admin: npx eslint .` | 0 errors, 2 pre-existing warnings (`react-refresh/only-export-components` in `AuthContext.tsx` and `UiContext.tsx`) |
| `admin: npm run build` | exit 0 |
| `backend: php artisan test` | **193 passed (1992 assertions)** |
| `backend: php artisan test --filter` on the authorization suites | 45 passed (664 assertions) |

## 14. Browser

There are 17 acceptance checks (see `checkpoint-f1-4-browser-tests.md`): 15 pass, 1 is partial (Held Carts, no open shift in dev), and 1 was not done in the browser (non-Admin RBAC, covered by unit and feature tests).

## 15. Limitations

- **Navigation sweep:** the sweep proves every rendered link reaches its real page. It does not re-test every workflow on those pages.
- **Held Carts:** not browser-verified with a live register (no open shift in dev; I didn't create one).
- **Non-Admin RBAC:** not verified in the browser (no account with known credentials).
- **Accordion after reload:** the active group re-opens after a reload or route change even if the user closed it. Other groups keep their saved state.
- **Context entries:** Customer 360° and Visual Page Builder appear only while their detail page is open.
- **Renamed entries:** several are sections or filtered views of an existing page (for example Pending Orders, Delivery Logs, Sitemap & Robots) rather than dedicated pages.
- **Authenticated JS:** about +6.7 kB gzip versus before, while the `/login` entry is smaller.
- **Group label casing:** labels render in title case, not uppercase, per the M2 design system.
- **Outstanding from Checkpoint F1:** the 8 `docs/admin/checkpoint-f1-*.md` docs and the F1 final report are still not written. F1.4 didn't write them.

**Stopped after Checkpoint F1.4.** No deploy and no production preparation.
