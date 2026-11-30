# CAT-2 queue processing

`ProcessCatalogImportJob` is dispatched after the preview job is marked `pending`. PHPUnit uses the sync queue, so tests finish inside the request. The app queue is the database queue. Redis is not used.

If no worker is running, the row stays `pending`. The API adds `queue_note`: “Queued on the database queue. It stays queued until a worker runs.” The admin shows that note only after refresh returns it. It does not mark the job completed on its own.

Each product group is one database transaction. A failed group is recorded as `group_failed` and does not roll back groups that already committed. The job status is `completed` when at least one group was saved and some failed, and `failed` when every group failed.

`payload.applied` stores the group keys that committed. A second `process()` skips those keys. The job tries once, so the queue will not automatically run it again. Re-posting execute after `completed` returns the same job and does not create another product.

Cancel before execute sets `cancelled` and deletes the stored file. `process()` returns immediately when the status is already `cancelled`. Between groups it also stops when `payload.cancel` is set.

The stored upload is deleted after a successful process and on cancel. Preview files remain until one of those happens. There is no scheduled cleanup beyond that.
