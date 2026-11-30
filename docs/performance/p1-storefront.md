# P1 storefront

Public catalog list, measured with the same profiler as the admin tables.

| Run | Warm p50 | Warm p95 | SQL | Bytes |
| --- | ---: | ---: | --- | ---: |
| `php artisan serve` :8000 | 229.79 ms | 257.70 ms | 7 queries / 24.61 ms | 8,755 |
| Apache :8001 after the query edits | 57.58 ms | 95.75 ms | 7 queries / 24.31 ms | 8,755 |

`storefront/.env.local` now uses `http://127.0.0.1:8001` for `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_API_ORIGIN`. Restart the Next dev server so it picks that up. Catalog fixture fallback was already off (`NEXT_PUBLIC_USE_CATALOG_FIXTURES=false`). This checkpoint did not replace live catalog calls with fixtures.

The public list meets the 100 ms warm p50 target on Apache. p95 is 95.75 ms.

## Compile repairs

These files did not typecheck at the start of the regression run. The repairs restore the statements that were already intended; they do not add a fixture fallback.

- `catalog-api.ts`: closed `liveSearchProducts` and returned the listing `query`.
- `ProductGrid.tsx`: removed a duplicated hook line and a duplicated `return`, and wired the wishlist hook that the cards already call.
- `products/[slug]/page.tsx`: imported `htmlToPlainText` for the meta description.
- `safe-html.test.ts`: imported `htmlToPlainText`.

`tsc --noEmit` then exited 0. Vitest: 33 files, 120 tests passed. `next build` exited 0 (45 static pages). Lint during that build warned about an unused `CmsEditorialBand` import, a `next/font` pages-router notice, and an unused `appearance` prop on `ProductGrid`.
