# CAT-2 import history

`GET /api/v1/staff/catalog/transfers/history` returns the signed-in user's import jobs, newest 50, where `payload.kind` is `catalog_import`. Status bulk jobs are not listed.

Shown fields: job id (UUID), filename, file type, mode, phase, status, total, processed, failed, summary counts, `started_at`, and `finished_at`. The user id is the existing `requested_by` foreign key. The original file path is not returned.

Statuses written by this checkpoint: `ready`, `pending`, `processing`, `completed`, `failed`, `cancelled`. A completed job with `failed > 0` is the completed-with-errors outcome. The status string stays `completed` so the existing enum remains one value per stored state. The admin prints the status string and the failed count.

`uploaded`, `validating`, and `completed_with_errors` are not stored. Preview is synchronous, so there is no separate validating state.
