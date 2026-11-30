# Checkpoint F1.4: Navigation Architecture

**Date:** 2026-11-19
**Scope:** Admin (`/admin`, Vite + React 19 + react-router-dom 7). There are no backend changes and no new dependencies.

## Single source of truth

The menu, search, active state, breadcrumbs ("Current section" trail) and RBAC filtering all read `admin/src/config/navigation.ts`.

| Type | Purpose |
|---|---|
| `NavGroup { id, label, icon, entries, secondary }` | One of the 17 approved groups, in approved order. |
| `NavEntry { id, label, mapping, to?, access?, match?, keywords?, canonical?, note? }` | One of the 109 approved submenus. |
| `NavMapping` | One of `functional`, `renamed`, `shortcut`, `context`, `merged` or `missing` (see `checkpoint-f1-4-route-mapping.md`). |
| `NavSecondaryRoute { id, label, to, access, keywords?, hidden? }` | An existing route that is outside the approved labels. It belongs to a group and can be searched, but isn't listed in the sidebar. |
| `NavAccess { anyOf?, allOf? }` | Existing permission keys only. |

Exported helpers:

- **`filterNavByPermissions(groups, permissions)`:** keeps only renderable entries (`functional`, `renamed`, `shortcut`, `context` with a `to`) that the user may access. It drops groups that have no non-context entry.
- **`resolveActiveNav(groups, { pathname, search, hash })`:** explicit route matching. There are no substring or `startsWith` checks.
  - Patterns are split into segments. A static segment scores +10, a `:param` segment +1, and segment counts must match exactly.
  - Query (`?orders_status=placed`) and hash (`#redirects`) requirements in an entry's `to` must be satisfied, and add weight when they are.
  - An entry beats a secondary route on equal path score. `shortcut`, `merged` and `missing` entries never claim a route.
- **`searchNav(visibleGroups, query, limit)`:** searches only the already-filtered groups, so results can never include an unauthorised or unavailable destination. See `checkpoint-f1-4-menu-structure.md`.

## Components

| File | Role |
|---|---|
| `components/shell/Sidebar.tsx` | Desktop inline sidebar plus mobile drawer, both built from the same `SidebarPanel`. Includes accordion, search, collapsed tooltips, focus trap and account row. |
| `components/shell/TopNav.tsx` | Drawer button (below 1024 px), collapse toggle (1024 px and up), "Current section" trail (1280 px and up), search launcher (Ctrl+K), notifications, profile. |
| `components/shell/CommandPalette.tsx` | Ctrl+K palette. It uses the same `searchNav` and keyboard navigation. |
| `hooks/useAdminNav.ts` | Returns `{ groups, active, activeGroup }`, memoised on the permission set and location. |
| `hooks/useHashScroll.ts` | Scrolls to `#section` targets once the page has loaded its data, which is needed for section-level menu items. |
| `context/UiContext.tsx` | `sidebarCollapsed` (persisted) and `mobileNavOpen`. |
| `components/admin/icons.tsx` | Inline SVG icons for the 17 groups (Lucide-equivalent shapes, no icon package). `NavIcon` maps each icon name to its component. |

## State and persistence

| State | Storage | Notes |
|---|---|---|
| Sidebar collapsed | `localStorage["shopmind.admin.nav.collapsed"]` (`"1"`/`"0"`) | Survives reloads. Storage errors are ignored. |
| Expanded groups | `sessionStorage["shopmind.admin.nav.expanded"]` | Per tab. The active group auto-opens once each time the active group changes. |
| Drawer open | in memory | Closes on Escape, an overlay click, a PUSH/POP navigation, or the viewport growing to 1024 px or wider. URL sync from tables uses REPLACE navigation and does **not** close it. |

## Route-level changes (no routes removed)

- **`routes/index.tsx`:**
  - `AdminShell` is `React.lazy`-loaded. `ProtectedShell` preloads it while auth resolves, which keeps the shell out of the login entry bundle (see `checkpoint-f1-4-final-report.md` §11).
  - **Same-path remount key:** `useSamePathRemountKey` remounts the outlet when a PUSH/POP navigation keeps the pathname but changes the query. This makes "All Orders" → "Pending Orders" reset the table state that is read from the URL on mount. REPLACE navigations (a table syncing its own filters) never remount.
- **Deep-linkable sections (additive):**

  | Page | What was added |
  |---|---|
  | SEO page | `#metadata`, `#redirects` |
  | General settings | `#store-profile`, `#commerce-defaults`, `#seo-indexing` |
  | Notification templates | `#channels`, `#delivery-logs` |
  | AI approvals | `?tab=catalog` |
  | POS terminal | `?panel=held` (opens the existing held-carts dialog, then removes the parameter) |

## Security model

Sidebar visibility is UX only:

- Every route is still wrapped by its layout's `RequirePermission`, which shows a "Permission required" state for a direct URL.
- Every API is still protected by backend `staff:*` middleware.

No permission keys were added and nothing checks role names. See `checkpoint-f1-4-rbac-navigation.md`.

## Design tokens

- **Colours:** brand `#5634D9` / hover `#4626BE`, canvas `#F7F7F9`, surface `#FFF`, ink `#171717`, muted `#666`, border `#E8E6E1`.
- **Font:** Manrope.
- **Sizes:** `--sidebar-width: 17rem` (272 px), `--sidebar-collapsed: 4.5rem` (72 px), and `--z-nav-tooltip: 65` for collapsed tooltips.

The black/orange reference branding was not used.
