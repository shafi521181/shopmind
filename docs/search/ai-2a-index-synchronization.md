# AI-2A index synchronization

`CatalogSearchObserver` is registered from `AppServiceProvider`.

| Change | Behavior |
| --- | --- |
| Product save, restore | Rebuild or remove the document from current rows. |
| Product soft delete | Remove the document. The foreign key also cascades on hard delete. |
| Variant create, or change of name, SKU, or status | Rebuild the parent document. |
| Variant price-only or cost-only save | No rebuild. Those fields are not in the document. |
| Inventory balance change | No observer. Stock is not indexed. |
| Category name, active flag, or parent | Rebuild products in that category. |
| Brand name or active flag | Rebuild products for that brand. |

Each sync also dispatches `IndexProductSearchDocument` after commit. The job allows 3 tries. The local queue is the database driver, so the in-request sync is what makes the index current without a worker. The job is the retry path.

The job stores the product id and the `updated_at` it observed. If the product is newer when the job runs, the job skips. It does not write an older snapshot. Running it twice does not create a second row.

Concurrent writers take a row lock and skip when the locked product `updated_at` is newer than the in-memory copy. This was tested as two sequential syncs plus the skip rule. Two database sessions racing at the same time were not executed.

Until the after-commit job runs, a database-queue-only deployment could lag. The synchronous observer closes that gap in the web request. A failed job can be retried safely because sync is idempotent.
