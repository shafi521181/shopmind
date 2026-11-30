# CAT-2.2 gap-to-evidence matrix

Written before code changes. Classifications use the CAT-2.1 reports and the current import, search, and admin login code. They are not new benchmark results.

| Item | Class | Evidence | CAT-2.2 action |
| --- | --- | --- | --- |
| 1000-row import execute about 805s | Performance concern | `cat-2.1-mysql-performance.md`. Preview and export stayed under 4s. | Reproduce on a new isolated database, then optimize only confirmed hot paths. |
| Full import payload is rewritten after every product group | Confirmed defect | `CatalogTransferService::process` saves the whole `payload`, including every group, inside the loop, and refreshes the job each group. | Persist progress without re-encoding the group list. Keep per-group applied keys so resume stays correct. |
| Draft saves queue a second search sync | Confirmed defect | `CatalogSearchObserver` calls `sync()` and then `IndexProductSearchDocument::dispatch()->afterCommit()` on every product and variant save. Drafts are not publicly visible, so the indexer only deletes a missing document and the worker runs that again. | Do not queue that job when the product is not publicly visible. Keep the inline delete so a draft cannot leave a document behind. |
| `ProcessCatalogImportJob` allows one attempt and sets no timeout | Missing test coverage | `tries = 1`. CAT-2.1 resumed by editing the payload, not by killing a worker. | Kill one isolated worker and record whether the job can resume. Raise tries only if the kill test shows the attempt is consumed. |
| Admin login form returned 419 | Missing test coverage | Cookie-jar login on port 8011 returned 200. The form on port 5175 did not. The same SPA logs in against port 8001 in normal use. | Capture the form request before changing CSRF. Fix the runner if the cookie never reaches the page. Do not weaken Sanctum. |
| Product page omitted brand and category names | Confirmed defect | The public product payload includes both names. `ProductDetailView` renders them only when a separate brand/category list lookup matches. That lookup produced no visible names in the CAT-2.1 browser run. | Show the names already present on the product payload. Do not redesign the page. |
| Second variant disabled | Known limitation | Import does not write inventory, so availability is `out_of_stock`. The buttons are disabled by the existing selector. | Leave the stock policy unchanged. Record the visible disabled state. |
| Oversized file and malformed XLSX | Missing test coverage | Validation `max:2048` and `unreadable_file` exist. CAT-2.1 did not execute them. | Add tests and record the HTTP status. |
| No scheduled file sweep | Known limitation | `deleteStored` runs when an import finishes or is cancelled. No scheduler command exists. | Audit retention. Add a scheduler only if a finished job leaves files behind. |
| Import does not publish, write stock, or download images | Known limitation | Accepted CAT-2 scope. | Do not expand it. |
| No date-range export | Out-of-scope feature | Not part of the accepted importer. | Do not add it. |
| AI Concierge chat against the fixture | Missing test coverage | Suggestions were grounded. No chat turn was sent. | Exercise the existing sandbox chat endpoint. No paid model. |
| OS-level worker kill | Missing test coverage | Documented CAT-2.1 partial. | Run on the isolated queue only. |
| COM-2 cart, checkout, orders, inventory, payment, shipping | Future launch blocker | Not certified. This checkpoint may only read them. | Read-only audit and a GO/NO-GO. No commerce code changes. |
| Public launch | Future launch blocker | CAT-2.1 and AI-2C.3 both say NOT READY. | Remains NOT READY. |

## Outcomes after the work

| Item | Result |
| --- | --- |
| Payload rewrite | Progress updates now write JSON paths. A 50-row execute dropped from 3942 queries to 1694. |
| Draft search queue | Unpublished saves no longer dispatch `IndexProductSearchDocument`. Inline removal remains. |
| Worker attempts | `tries` is 3 and `timeout` is 1200. A forced kill of job 8 resumed from 49 to 200 with no duplicate SKUs. |
| Resume counters | The first kill, job 6, finished with 150 rows but `summary.created_variants` 45. `process()` now restores variant, failed, and error counters. Job 8 finished at 200/200. |
| Admin 419 | Direct cross-port form login stayed 419. The same form returned 200 through an env-gated Vite proxy. CSRF was not disabled. |
| Product labels | Isolated PDP showed brand, category, price, out of stock, and the placeholder image. |
| Concierge | `ShoppingAssistantService::chat` returned the one published fixture for English and Bangla. Provider mode was sandbox. |
| Oversized and malformed files | New sqlite test expects 422 and no stack trace. It passed inside the full suite. |
| File sweep | No scheduler added. Finished and cancelled imports still delete their stored file. |
| 1000-row execute | 757.4s before, 404.5s after. Still too slow for an operational import. |
