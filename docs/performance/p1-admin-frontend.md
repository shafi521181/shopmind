# P1 admin frontend

## What was already in place

`useServerTable` debounces search (320 ms), stores an `AbortController`, and syncs `page`, `per_page`, `q`, `sort`, and `dir` to the URL. Pages that use it do not refetch from a sidebar render. TanStack Query was not added. The existing hook already covers dedupe-by-abort and debounce, and the measured problem was the API server.

`main.tsx` wraps the app in `StrictMode`. In Vite dev, effects run twice, so brands, categories, summaries, and some list calls appear twice in the network log. The products table request fired once. Production build does not double-invoke those effects.

## What changed

- `admin/.env` now calls `http://127.0.0.1:8001/api/v1`. Restart Vite after changing it.
- Product editor load starts the product, warehouses, brands, categories, attributes, and related-product pool together. It used to wait for the selector calls, then warehouses, then the product. Fields are unchanged. Dirty-only variant saves were not modified.
- Removed an unused `useEffect` import in `AdminShell.tsx` so ESLint is clean of that error.

## Browser timings

In-app navigations on `http://127.0.0.1:5174`, signed in as the local admin. The number is the slowest staff API duration recorded by the browser for that transition, not a separate paint timestamp. The heading for each page was present when the probe returned.

| Page | Slowest staff API |
| --- | ---: |
| Categories | 192 ms |
| Brands | 74 ms |
| Attributes | 135 ms |
| Orders | 118 ms |
| Customers | 101 ms |
| Stock balances | 158 ms |
| Suppliers | 151 ms |
| Coupons | 120 ms |
| CMS pages | 68 ms |
| CMS media | 114 ms |
| Product media | 144 ms |
| Sales analytics | 154 ms |
| Staff | 110 ms |
| Audit log | 147 ms |
| Reviews | 91 ms |
| Tickets | 83 ms |

Products search for `Lumina` produced one request (`q=Lumina`, 129 ms) and one row, `Lumina Acoustic Wireless`. The URL gained `products_q=Lumina`.

A full reload of the product editor queued many calls on the browser’s per-host connection limit. In that sample the product document finished in 238 ms while a parallel `products?per_page=50` showed 1,031–1,352 ms of resource time. Curl’s warm p50 for the product document on Apache is 51 ms. The long resource time is queueing in the browser, not SQL.

## Lint and build

Admin ESLint: 0 errors, 2 existing `react-refresh/only-export-components` warnings in `AuthContext.tsx` and `UiContext.tsx`. Vitest: 33 files, 129 tests passed. `npm run build` (`tsc -b` and Vite) succeeded. Main bundle 307.76 kB (gzip 94.26 kB).
