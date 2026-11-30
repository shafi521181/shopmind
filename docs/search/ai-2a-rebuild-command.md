# AI-2A rebuild command

`php artisan search:reindex-products`

| Option | Behavior |
| --- | --- |
| `--dry-run` | Counts eligible and ineligible products. Writes nothing. |
| `--product=` | Rebuilds one product id. |
| `--chunk=` | Chunk size. Default 100. Uses `chunkById`. |
| `--keep-stale` | Skips deletion of documents whose product row no longer exists. |

The command never truncates the index first and never updates product rows. A second run reports unchanged rows when the hash matches. Failed products are printed and the command exits non-zero. Successful non-dry runs store `search.last_rebuild` in the cache with finish time and duration.

`php artisan search:status` prints eligible products, indexed documents, missing documents, stale documents, max document version, failed jobs whose payload names `IndexProductSearchDocument`, and the last rebuild time. If the failed-jobs table is absent, that line is `Not available`.

Shared run after migration, without editing the saree:

```text
dry-run: indexed=1 unchanged=0 removed=0 failed=0
rebuild: indexed=1 unchanged=0 removed=0 failed=0
eligible_products=1
indexed_documents=1
missing_documents=0
stale_documents=0
document_version=1
failed_indexing_jobs=0
last_successful_rebuild=2026-11-20T19:52:38+00:00
last_rebuild_duration_ms=150
```

Product `updated_at` remained `2026-11-20 19:16:01`. Reserved inventory remained 0.
