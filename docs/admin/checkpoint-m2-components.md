# Checkpoint M2 — Shared Components

Barrel: `admin/src/components/admin/index.ts`

| Required | Implementation |
|----------|----------------|
| AdminPageHeader | Alias of `PageHeader` |
| AdminSectionHeader | `ui/AdminSectionHeader.tsx` |
| StatCard | Alias of enhanced `KpiCard` |
| StatusBadge | Existing `commerce/StatusBadge` |
| PrimaryButton / SecondaryButton / IconButton | `ui/Button.tsx` |
| SearchInput | `ui/SearchInput.tsx` |
| FilterTrigger | `ui/FilterTrigger.tsx` |
| EmptyState | Existing |
| ErrorState | `ui/ErrorState.tsx` |
| LoadingSkeleton / TableSkeleton | `ui/LoadingSkeleton.tsx` |
| ConfirmationDialog | Existing `ConfirmDialog` |
| ToastNotification | Existing `ToastViewport` + UiContext |
| FormField / FormSection / StickyFormActions | `ui/FormSection.tsx` |
| DetailPanel | `ui/DetailPanel.tsx` |
| ActionMenu | `ui/ActionMenu.tsx` |
| Breadcrumbs | Existing |
| TabNavigation | `ui/TabNavigation.tsx` |
| Drawer / Modal | Existing |
| BulkActionBar | `ui/BulkActionBar.tsx` |
| DataTable (visual) | Selection + bulk bar + “Showing X–Y of Z” (client) |

## Accessibility notes

- ActionMenu: `aria-expanded`, Escape closes, outside click closes
- Bulk bar: `role="region"` + clear selection
- Focus ring via `:focus-visible` tokens
- FormField required announces via `sr-only`

## Non-goals

Full server pagination / query optimization → **M3**  
Complete product editor fields → **M4**
