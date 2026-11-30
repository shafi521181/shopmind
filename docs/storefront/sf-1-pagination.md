# SF-1 pagination

The existing `useProductListing` → `useHybridPagination` → `HybridPagination` path was kept. Default page size is 12. The browser does not download the full catalog to paginate.

| Route | Observed |
|---|---|
| `/shop` | “Showing 12 of 17”. Page 1 and page 2. Page 2 URL `/shop?page=2` showed 5 different products. Load Next 5 Pieces is present. |
| `/categories/fashion-silks` | “Showing 12 of 13”. Page 2 and Load Next 1 Piece are present. |
| `/deals` | 2 offers. Pagination hidden. |
| `/search?q=linen` | 1 product. Pagination hidden. |

Numbered pages replace the grid. Load More appends. Filters and sort stay in the listing query, which is sent to the API.
