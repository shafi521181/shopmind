# CAT-2.2 file lifecycle

No scheduler or prune command was added.

`CatalogTransferService::preview` stores the upload at `catalog-imports/{uuid}.csv|xlsx`. Preview does not create products.

`process()` calls `deleteStored()` after the group loop, before the job is marked done. `cancel()` calls `deleteStored()` and sets status `cancelled`. `deleteStored()` ignores a path that contains `..` and otherwise deletes that one storage path.

A worker killed mid-import leaves the stored file in place. The resumed job deletes it when it reaches the end of `process()`. Job 8 reached phase `done` after its forced stop and resume, which is the path that deletes the file. The storage directory was not listed file by file.

Error rows stay on `catalog_bulk_jobs.errors` and inside the payload. They are not a separate download file. Export builds the CSV or XLSX in the response and does not leave an export artifact on disk.

Finished-job retention, a date-range export, and a scheduled sweep of orphaned files remain deferred. Nothing in this checkpoint deleted files belonging to another job.
