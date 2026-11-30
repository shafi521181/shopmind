# Checkpoint C — API Contracts

**Base:** `/api/v1`  
**Auth:** Sanctum session + `staff:{permission}` except public CMS read / form submit / preview-by-token.

## Permissions

| Permission | Roles | Use |
|------------|-------|-----|
| `cms.view` | Admin, Manager, Support | Read pages, schemas, media, nav, forms, schedules |
| `cms.manage` | Admin, Manager | Create/edit pages, sections, media, nav, forms, preview tokens |
| `cms.publish` | Admin, Manager | Approve, reject, publish, schedule cancel, rollback |

## Public

| Method | Path | Notes |
|--------|------|-------|
| GET | `/cms/homepage` | Published homepage sections only |
| GET | `/cms/pages/{slug}` | Published page; optional `locale`, `device` |
| GET | `/cms/preview?token=` | Draft preview; always `noindex` |
| POST | `/cms/forms/{key}/submit` | Rate-limited; honeypot |

## Staff — view

| Method | Path |
|--------|------|
| GET | `/staff/cms/section-schemas` |
| GET | `/staff/cms/pages` (q, status, workflow_status, locale, template, archived filters) |
| GET | `/staff/cms/pages/{page}` |
| GET | `/staff/cms/pages/{page}/sections` |
| GET | `/staff/cms/pages/{page}/revisions` |
| GET | `/staff/cms/pages/{page}/revisions/compare?left=&right=` |
| GET | `/staff/cms/global-sections` |
| GET | `/staff/cms/media` |
| GET | `/staff/cms/navigation` |
| GET | `/staff/cms/forms` |
| GET | `/staff/cms/schedules` |

## Staff — manage

Pages: create, update (`lock_version` → 409), duplicate, archive, restore, section upsert/reorder/update/enable/visibility/duplicate/delete, submit, preview-token.

Globals / media / navigation / forms: full CRUD-style endpoints as wired in `routes/api.php`.

## Staff — publish

Approve, reject, publish (`publish_at` optional), cancel-schedule, rollback, schedule cancel, process-due.

## Concurrency

Send `lock_version` on page update / section reorder / upsert. Mismatch → HTTP **409** `cms_version_conflict`.

## Reserved slugs

Blocked: `shop`, `brands`, `cart`, `checkout`, `account`, `ai`, `search`, `compare`, `wishlist`, `login`, `register`, `api`, `admin`, `orders`.  
Allowed CMS pages: `about`, `journal`, `help`, `home`, etc.
