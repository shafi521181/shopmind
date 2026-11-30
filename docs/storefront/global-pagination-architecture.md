# Global Pagination — Architecture (§02–§08, §10–§12, §15–§16)

One implementation serves every paginated storefront listing:

```
server page.tsx ── loadProductListing(parseListingQuery(searchParams, defaults))
      │  (SSR: first page for the current URL, real API total)
      ▼
<View initial={listing}> ── useProductListing(initial, defaults)
                               ├─ useListingUrl → query + patchQuery (filters/sort → URL)
                               └─ useHybridPagination({ initial, fetchPage, getId, scrollTargetRef })
                                     ▼
                         <HybridPagination pagination copy={paginationCopy.X} />
                           ├─ status line + <PaginationProgress>
                           ├─ <PaginationNumbers>   (replace)
                           └─ <LoadMoreButton>      (append)
```

## Files

| File | Responsibility |
|---|---|
| `storefront/src/lib/pagination-utils.ts` | Pure helpers: `PRODUCT_PAGE_SIZE` (12), `getTotalPages`, `clampPage`, `shouldShowPagination`, `getPageItems` (ellipsis layout), `getProgressPercent`, `getNextPageCount`, `mergeUniqueById`, `parsePageParam`, `buildPageHref`, `toPageResult` (Laravel `meta` adapter) |
| `storefront/src/hooks/useHybridPagination.ts` | State machine: replace/append, abort, stale-result guard, URL sync, scroll, retry |
| `storefront/src/components/pagination/HybridPagination.tsx` | Composite UI + `paginationCopy` (labels per content type) |
| `storefront/src/components/pagination/PaginationNumbers.tsx` | `<nav>` of real `<a href>` links; Previous/Next; `aria-current` |
| `storefront/src/components/pagination/PaginationProgress.tsx` | `role="progressbar"` thin bar |
| `storefront/src/components/pagination/LoadMoreButton.tsx` | Black pill button with busy state |
| `storefront/src/components/pagination/PaginationSkeletonGrid.tsx` | Skeleton cards while loading |
| `storefront/src/features/catalog/hooks/useProductListing.ts` | Catalog binding: URL query + `searchProducts` fetcher + listing ref |
| `storefront/src/features/catalog/lib/design-card-mappers.ts` | Real `Product` → Design card shapes (no invented fields) |

Removed: `components/ui/Pagination.tsx`, `features/catalog/components/ListingPagination.tsx`.

## Visibility and copy

- Rendered only when `total > pageSize`; at `total ≤ pageSize` the whole control (count, bar, numbers, button) is absent.
- Status: "Showing **{displayed}** of {total} {noun}" where `displayed = items.length` (grows with Load More).
- Progress: `displayed / total` (0–100 %, clamped).
- Load More label counts the real next page: `min(pageSize, total − highestLoadedPage × pageSize)`.

| Copy key | Noun | Load More label | Nav label | Used by |
|---|---|---|---|---|
| `products` | curated pieces | Load Next N Pieces | Product pages | `/shop`, `/categories*` |
| `searchResults` | matching products | Load Next N Matches | Search result pages | `/search` |
| `deals` | active deals | Load Next N Deals | Deal pages | `/deals` |
| `articles` | articles | Load More Articles | Article pages | reserved (no listing yet) |
| `reviews` | reviews | Load More Reviews | Review pages | reserved (no public API yet) |

## Two methods (§05)

| | Page numbers / Previous / Next | Load More |
|---|---|---|
| Items | **Replace** with page N | **Append** page `highestLoadedPage + 1` |
| URL | `history.pushState(?page=N)`, other params preserved, `page=1` omitted | Unchanged (see URL strategy) |
| Scroll | Listing scrolled into view (`smooth`, or `auto` under reduced motion) | None |
| Current page | N | Highest loaded page |
| Exhausted | Next disabled at last page | Button removed |

Links are real `<a href="?page=N">`: crawlable, work before hydration (full navigation), and
modifier/middle clicks open new tabs. Plain left clicks are intercepted for the client fetch.

## State model and integrity (§06, §10)

- State: `{items, startPage, highestLoadedPage, pageSize, total, totalPages, status, error}`; totals always come from the latest API response.
- **Dedupe:** appends go through `mergeUniqueById(existing, incoming, getId)` on the stable product `id`.
- **Abort:** each request aborts the previous one (`AbortController` passed to `apiClient`).
- **Stale guard:** a generation counter increments whenever `initial` changes; any response from an older generation is dropped, so appends never land after a filter change.
- **Filter/sort change:** `patchQuery` → `router.push` without `page` → server re-renders page 1 → new `initial` object → state resets (appended items cleared).
- **Out-of-range page:** server (`loadProductListing`) and client both refetch the last real page when `page > totalPages`.
- **Errors:** `role="alert"` message with Retry that repeats the failed mode and page.

## Page-number layout (§07)

`getPageItems(current, totalPages)` returns at most 7 slots:

| Case | Example (11 pages) |
|---|---|
| ≤ 7 pages | `1 2 3 4 5 6 7` |
| Near start | `1 2 3 … 11` |
| Middle | `1 … 4 5 6 … 11` |
| Near end | `1 … 9 10 11` |

An ellipsis that would hide a single page shows that page number instead.

## URL strategy (§11)

- `?page=N` is the single source for the numbered page; deep links render page N on the server.
- Back/Forward: `useSearchParams` change → replace fetch for that page (no scroll jump on history restore beyond the listing).
- Load More does **not** write the URL. A reload or shared link after Load More shows the page the
  user started on, which is a stable, crawlable state; appended pages are a session convenience.
- Filters/sort: owned by `useListingUrl`; changing them drops `page`.

## Design (§12)

Design tokens only: centred status line (`font-body-md`, bold count), 4 px bar
(`bg-surface-container-highest` track, `bg-primary` fill, max width `xs`), white rounded-full
Previous/Next with chevrons (icons only below `sm`), 36–40 px circular numbers, active page
`bg-primary text-on-primary`, black rounded-full Load More (`bg-on-surface`, `hover:bg-primary`,
"Loading…" + `aria-busy` while appending).

## Accessibility (§16)

`<nav aria-label>` per content type; `aria-current="page"`; disabled ends are `aria-disabled` spans
(not focusable links); `focus-visible` outline rings; status line is `aria-live="polite"`;
`aria-busy` on the listing while loading; progress bar exposes `aria-valuenow/min/max` + label;
reduced-motion honoured for scroll and transitions; no horizontal overflow from 360 px up.

## Adding pagination to a new listing

1. Server: return a `PageResult<T>` (use `toPageResult` for Laravel `meta`).
2. Client: `useHybridPagination({ initial, fetchPage, getId, scrollTargetRef })`.
3. Render `<HybridPagination pagination={…} copy={paginationCopy.<type>} />` below the grid.
4. Add a copy entry if the content type is new. Never pass a static total.
