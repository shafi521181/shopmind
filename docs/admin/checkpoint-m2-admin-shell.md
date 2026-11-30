# Checkpoint M2 — Admin Shell

> **Superseded for navigation by Checkpoint F1.4.** The menu is now the approved 17-group architecture in `admin/src/config/navigation.ts`. Collapsed tooltips are real `role="tooltip"` elements instead of `title`, there's sidebar menu search, and `AdminShell` is lazy-loaded. See `checkpoint-f1-4-navigation-architecture.md`.

## Layout

- `AdminShell` — canvas background, max content width 1440px
- Sticky desktop sidebar + mobile drawer (shared `NavBody`)
- Compact sticky header with search (Command Palette / Ctrl K), notifications, profile

## Sidebar

| Feature | Status |
|---------|--------|
| ShopMind AI logo + Operations | Done |
| All 17 module groups preserved | Done |
| Collapsible groups | Done |
| Collapsible width | Done (`sidebarCollapsed`) |
| Active route highlight + left rail | Done |
| Inline SVG icons (no icon pack) | Done |
| Tooltips via `title` when collapsed | Done |
| Role filter (`filterNavByPermissions` + `hasAnyPermission`) | Done |
| Mobile drawer (Escape + backdrop) | Done |
| Settings pinned at bottom | Done |

## Header

| Feature | Status |
|---------|--------|
| Global search → existing Command Palette | Done |
| Notifications panel | Done (shows only when items provided) |
| Profile + role | Done |
| Sidebar toggle | Done |

**Note:** Protected shell still passes one real UX reminder notification (RBAC disclaimer) — not a fake commerce badge count.

## Files

- `admin/src/layouts/AdminShell.tsx`
- `admin/src/components/shell/Sidebar.tsx`
- `admin/src/components/shell/TopNav.tsx`
- `admin/src/context/UiContext.tsx` (`mobileNavOpen`)
- `admin/src/components/admin/icons.tsx`
