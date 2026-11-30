# CAT-2 final acceptance report

Shared MySQL was not migrated, reseeded, or given synthetic products. The Pistachio saree was listed on the bulk screen and was not selected. No import was executed against it. `backend/.env` and port 8001 were not changed. Nothing was deployed or committed.

## 1. Existing catalog audit — PASS

Products, variants, brands, categories, attributes, options, media, publication, inventory balances, and search documents already exist from CAT-1. CSV import and export did not. `catalog_bulk_jobs` and `ProductCatalogService` were the pieces to extend.

## 2. Architecture changes — PASS

`CatalogSpreadsheet`, `CatalogTransferService`, `ProcessCatalogImportJob`, and `AdminCatalogTransferController` sit on those services. Controllers stay thin. No second product table.

## 3. Database changes — PASS

No migration. Import rows live in `catalog_bulk_jobs.payload` with `kind = catalog_import`. PHP enum `CatalogBulkJobStatus` gained `ready` and `cancelled`. The column was already a string.

## 4. CSV import — PASS

`CatalogTransferTest` uploaded a UTF-8 CSV, previewed without inserts, then created one draft. Bangla name `নমুনা ল্যাম্প` and SKU `00123` were stored. Price became 125000 minor units.

## 5. XLSX import — PASS

An XLSX written by the same reader/writer imported SKU `XLSX-1`. A cell with an `<f>` formula was rejected and its cached value was not used. A numeric SKU cell returned `sku_must_be_text`.

## 6. Import template — PASS

Template download is `GET /api/v1/staff/catalog/transfers/template`. The live admin call returned 200 in 254 ms. The sample row is documentation only.

## 7. Column mapping — PASS

One file header can be mapped to a known field. The feature test mapped `title` to `product_name` and the preview was `ready`. The admin panel has that pair of controls.

## 8. Multi-variant handling — PARTIAL

Rows share `product_group`. Duplicate attribute combinations in one group returned `duplicate_combination` and created nothing. The writer can add further variants after the first, and that successful two-variant create was not given its own test.

## 9. Brand and category mapping — PASS

Names match after trim and case folding. Digit-only cells match ids. Unknown brand was rejected. Nothing in the taxonomy tables is created or rewritten by the importer.

## 10. Validation engine — PASS

The failed preview reported `invalid_price`, `duplicate_sku_in_file`, `unknown_brand`, `duplicate_combination`, `publication_not_allowed`, and `remote_media_not_allowed`, with row and column. Product count stayed 0.

## 11. Preview and dry run — PASS

Preview writes a job row and does not call product create or update. The test measured the product count before execute.

## 12. Import modes — PASS

`create_only` rejected an existing SKU. `update_existing` required `acknowledge_price_changes` before 1000 minor became 1200, and it did not write inventory. `upsert` of an unchanged export left one product and one SKU.

## 13. Queue processing — PARTIAL

PHPUnit runs the sync queue, so execute finishes in the request. The database queue is unchanged and Redis was not added. A pending job tells the client it stays queued until a worker runs. That idle-worker state was not produced on the live queue.

## 14. Retry and idempotency — PASS

The job tries once. Posting execute again after `completed` did not create a second product. `payload.applied` skips groups that already committed if `process()` runs again.

## 15. Import history — PASS

History is the signed-in user's import jobs, 50 newest. The feature test saw one row. The live history call returned 200 and the screen showed no rows for that account.

## 16. Error reporting — PASS

The error CSV contains row, column, code, message, and value. The test found `invalid_price` and did not find a stack trace.

## 17. CSV export — PASS

Export kept `00123`, omitted cost, and the live export call returned 200 in 255 ms.

## 18. XLSX export — PASS

The feature test decoded the workbook and read SKU `00123` back as text. The browser check used CSV only.

## 19. Round-trip — PASS

Export, then `upsert`, did not duplicate the product or the SKU. Exported `status` is `draft` because import cannot publish. A re-import therefore does not change publication.

## 20. Media mapping — PARTIAL

Remote URLs are rejected. Ids must already belong to the matched product. No bytes are downloaded and no media rows are deleted. A successful attach of an existing id was not executed in a test.

## 21. Bulk operations — PARTIAL

Status changes still use the existing bulk job. The screen can also send a category id and a brand id, and the confirm text says price and stock are not changed. Those two inputs have no new feature test. Bulk delete was not added.

## 22. Admin UI — PASS

`/commerce/catalog/bulk` shows the import region, template button, mode, file input, column map, export filters, and history button. Vitest covers preview, confirm, completed status, the queued note, the error report, selected export, and the permission gate. The approved navigation list was not given a new link; “Bulk status update” already opens this route.

## 23. Permissions — PASS

Support staff receive 403. A second manager receives 403 on another user's job. The UI also hides the panel without `catalog.manage`.

## 24. Security — PASS

Oversized files, a broken workbook, and a `.txt` upload are 422. Stored names are UUIDs. Formula cells are rejected on import and quote-prefixed on export. Execute does not replay a cancelled or completed job into new products.

## 25. Search index synchronization — PASS

The draft import had no search document. After the existing publication service published the fixture, one document existed and `GET /api/v1/catalog/products?q=Capstone%20Transfer%20Lamp` returned total 1. Ranking and the 200-candidate cap were not edited. The cap test in the full suite still returned 50, 200, and 200.

## 26. Storefront compatibility — PARTIAL

The public catalog API accepted the published fixture. The running storefront was not pointed at that SQLite database, so the product page, cart, and concierge were not opened on the imported row. Storefront source was not changed for this checkpoint.

## 27. Performance — PARTIAL

SQLite preview, including the job insert: 50 rows 79.41 ms, 200 rows 132.46 ms, 500 rows 343.84 ms, 1,000 rows 1,162.89 ms. All four stayed `ready` and created no products. Memory, query count, export duration, and an isolated MySQL run were not measured. This is not a production capacity claim.

## 28. Browser acceptance — PARTIAL

Desktop admin load, template 200, history 200, and export 200 were observed. The saree checkbox was not used. Upload, validation, confirm, and progress were not run in the browser because preview would write a shared job row and execute would write products. Phone width and a screen reader were not run. Details are in `cat-2-browser-acceptance.md`.

## 29. Laravel test results — PASS

278 passed, 3,078 assertions, 118.30 seconds, exit 0.

## 30. Storefront test results — PASS

TypeScript exit 0. ESLint 0 errors and 3 existing warnings. Vitest 142 passed, 38 files, exit 0. Production build exit 0.

## 31. Admin test results — PASS

TypeScript exit 0. ESLint 0 errors and 2 existing warnings. Vitest 131 passed, 34 files, exit 0. Production build exit 0 in 638 ms.

## 32. Remaining limitations

- Import cannot publish, cannot set stock, and cannot download images.
- Successful multi-variant create and existing-media attach lack a dedicated execute test.
- Category and brand bulk fields reuse the old job and are not separately tested.
- Idle database-worker behavior, peak memory, and isolated MySQL scale were not measured.
- The 200 lexical candidate cap is unchanged.
- Date-range export is not implemented.
- Preview files are removed on execute or cancel, with no extra scheduled sweep.
- Public launch blockers from earlier checkpoints are unchanged.

## 33. CAT-2 acceptance recommendation — PASS

The import, preview, execute, export, history, and error-report paths are implemented and covered on SQLite, and the admin screen is on the existing bulk route. The partials above are limits, not missing writers for the main CSV and XLSX path.

## 34. Recommended next checkpoint

Do not start it in this session. The useful follow-up is an isolated MySQL scale run and a dedicated two-variant execute test, still without touching the shared saree. Search ranking and the candidate cap stay out of that work unless a later checkpoint asks for them.

## 35. Full platform launch readiness — NOT READY

CAT-2 does not authorize public launch. Live LLM calls, embeddings, payment go-live, courier go-live, and the earlier environment blockers were not part of this work and are not cleared.
