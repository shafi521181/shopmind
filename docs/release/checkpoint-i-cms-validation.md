# Checkpoint I — CMS Validation

## Command

```text
cd backend
php artisan test --testsuite=Feature --filter=Cms
# EXIT=0 — 28 tests, 207 assertions
```

## Covered workflows

Draft/section CRUD, order, visibility, preview tokens, publish gate (31 publishable types), schedule, global sections, rollback snapshot, public published-only page/nav/campaigns, homepage **draft** seed (not auto-published).

## Storefront

Editorial bands + sanitized journal body from Checkpoint H retained. Sitemap does not fail when CMS APIs time out.

## Gate

**PASS** (API Feature suite). Manual Admin builder click-path not re-executed in I.
