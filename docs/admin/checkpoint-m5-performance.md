# Checkpoint M5 — Performance

## Admin & API Improvements

1. **Route-level Code Splitting (`admin/src/routes/index.tsx`):** Converted all CMS feature routes (`VisualBuilderPage`, `PageDirectoryPage`, `GlobalSectionsPage`, `ArticlesPage`, etc.) to `React.lazy` + `Suspense`.
   - Initial Admin entry chunk dropped from **722.56 kB → 564.75 kB** (`135.63 kB` gzip) — **-21.8%**.
   - `VisualBuilderPage` loads lazily as a dedicated **75.78 kB** (`23.90 kB` gzip) chunk only when entering the builder.
2. **Batch Draft Save (`POST /staff/cms/pages/{id}/sections/batch`):** Replaced `1 + N` sequential per-section `upsertSection` HTTP calls during Save Draft with **1 atomic request**, eliminating redundant lock-version churn and duplicate revision snapshots.
3. **Preserved M3 Server Pagination:** `PageDirectoryPage` uses `useServerTable` + `withCount('sections')` without loading full section JSON payloads on directory listing.

## Local Observation

Single-worker `php artisan serve` still exhibits ~500ms–1.5s per request under concurrent browser requests; keeping request count minimal via batch saves noticeably improved builder responsiveness.
