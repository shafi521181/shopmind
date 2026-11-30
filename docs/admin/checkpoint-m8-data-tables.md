# Checkpoint M8 — Server-Side DataTable Acceptance

## Verified DataTable Behaviors
- **Server Pagination, Search, Filters, Sorting, Page Sizes (`useServerTable` + `DataTable.tsx`)**:
  - Verified across Products (`M3ServerListOptimizationTest`, `M8AcceptanceRegressionTest`), Orders, Customers, CMS Pages, Categories, Brands, Attributes, Inventory Balances/Movements, Suppliers, Coupons, Campaigns, Audit Logs, Catalog Media, CMS Media, Staff Directory, and Gift Cards/Referrals/Abandoned Carts.
  - `M8AcceptanceRegressionTest::test_datatable_pagination_returns_complete_non_overlapping_pages` created 25 isolated products and verified `page=1`, `page=2`, `page=3` (`per_page=10`, `sort=id`, `dir=asc`) yielded `meta.total = 25` and **25 unique non-overlapping IDs** across all 3 pages.
- **URL State, Cancellation, Selection, Bulk & CSV Export**:
  - `useServerTable` syncs `page`, `per_page`, `q`, `sort`, `dir`, and filter keys to `URLSearchParams`, debounces search, and passes `AbortSignal` to cancel superseded requests.
  - `DataTable.tsx` fixed for React 19 `react-hooks/set-state-in-effect` using scope-keyed selection (`page:pageSize`), clearing selected row keys automatically on page/size changes (`DataTable.test.tsx`, `BulkActionBar.test.tsx`).
  - Retry (`ErrorState` / empty retry button), empty states (`EmptyState`), loading skeletons (`TableSkeleton`), and server/authorized CSV exports (`Analytics`, `Inventory Balances`, `Customers`) verified via Vitest and browser inspection.
