# Checkpoint C — Publishing Workflow

## States

`draft` → `in_review` → `approved` → `scheduled` → `published` → `archived`

Immediate publish is allowed from `approved` (or already `published` / `scheduled` when re-processing) without requiring a schedule.

## Operations

| Action | Permission | Behavior |
|--------|------------|----------|
| Save draft | manage | Edit page/sections; published pages revert to draft when approval required |
| Submit | manage | → in_review |
| Reject | publish | in_review → draft + reason in meta |
| Approve | publish | in_review → approved |
| Publish now | publish | Atomic snapshot + revision; status published |
| Schedule | publish | `publish_at` future → workflow scheduled, status draft, schedule row pending |
| Cancel schedule | publish | Pending → cancelled; page back to approved |
| Archive / restore | manage | Soft archive markers |
| Rollback | publish | Restore snapshot sections → draft |

## Scheduler runtime

```bash
# Every minute (cron / systemd)
php artisan schedule:run

# Direct
php artisan cms:process-schedules
```

`CmsPublicationScheduleService::processDue()`:

1. Selects pending rows with `scheduled_for <= now`
2. Atomically claims `pending → processing`
3. Executes publish/unpublish/archive
4. Marks `done` or `failed` with reason
5. Idempotent / overlap-safe via `withoutOverlapping` schedule + claim update

Timezone: schedule metadata stores `Asia/Dhaka`; comparisons use application clock (tests inject Carbon).

## Preview

Staff issues a short-lived token (`CMS_PREVIEW_TTL_MINUTES`, default 30).  
`GET /cms/preview?token=` returns draft JSON with `is_preview` + `noindex` / `robots: noindex,nofollow`.  
Public slug endpoints never return drafts.
