# Checkpoint M3 — Other Modules

## Upgraded in M3

| Module | Frontend | Backend notes |
| --- | --- | --- |
| CMS Pages | `PageDirectoryPage` server table | `withCount('sections')`, search/filter/sort/page |
| Brands | `BrandsPage` server table | search/sort/page on `AdminBrandController` |
| CMS Articles | API only | `adminIndex` search/sort/page (UI still mostly client) |
| CMS Media | API | page clamp + search already present |

## Deferred / partial (documented honestly)

| Module | Why deferred |
| --- | --- |
| Categories | Full tree + templates/attributes required by editor; slim list would break UX |
| Attributes | Small reference dataset; still client DataTable |
| Inventory | Separate operational UX; not measured as top latency on seed |
| Promotions | Already paginate(25) campaigns/coupons; admin UI not fully migrated to `useServerTable` |
| ~120 screens inventory from M1 | Only priority directories converted — **do not claim all screens upgraded** |

## Additional API work recommended for later

- Slim category list endpoint for picker vs full tree for editor
- Inventory balances list allowlisted sort + stock filters UI wiring
- Promotions campaign directory → `useServerTable`
- Articles/Media pages → full server DataTable UX parity
