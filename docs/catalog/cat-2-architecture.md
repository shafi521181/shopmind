# CAT-2 architecture

CAT-2 adds catalog import and export on top of the CAT-1 product model. It does not add a product table and it does not write products through a second code path.

## Reused

- `ProductCatalogService::create`, `update`, `createVariant`, and `updateVariant` remain the writers. Create still forces `draft` and a null `published_at`.
- `ProductPublicationService` still owns publication and the default price rollup.
- `CatalogSearchObserver` still refreshes `product_search_documents` after a committed product save. Drafts are not eligible, so an import does not create a public search document.
- `catalog_bulk_jobs` stores the preview, the plan, and the outcome. `payload.kind` is `catalog_import`. No new table and no shared-MySQL migration.
- Staff routes stay behind `auth:sanctum`, `account.active`, and `staff:catalog.manage`.

## Added

- `App\Support\Catalog\CatalogSpreadsheet` reads and writes CSV and the first worksheet of an XLSX file. PHP `ZipArchive` is used. No spreadsheet Composer package was added.
- `App\Services\Catalog\CatalogTransferService` validates, previews, executes, exports, and builds the error report.
- `App\Jobs\Catalog\ProcessCatalogImportJob` runs execution. `$tries` is 1.
- `AdminCatalogTransferController` exposes template, preview, show, errors, execute, cancel, history, and export under `/api/v1/staff/catalog/transfers`.
- The admin bulk page at `/commerce/catalog/bulk` now includes `CatalogTransferPanel`. The approved 109-entry navigation list was not given a new link. The existing “Bulk status update” entry already opens this route.

## Formula decision

A cell that contains an Excel `<f>` formula is rejected. The cached `<v>` value is not imported. A CSV text cell whose trimmed value starts with `=`, `+`, `-`, or `@` is rejected, except a plain signed decimal. Export prefixes a formula-looking text cell with a single quote so the file is not executable when opened in a spreadsheet.

## SKU decision

SKU cells stored as Excel numbers are rejected with `sku_must_be_text`. CSV SKUs stay strings, including leading zeros. Saved SKUs are uppercased by the existing variant writer.
