# Checkpoint C — Security

## RBAC

Enforced on Laravel routes via `staff:cms.view|manage|publish` (`EnsureStaff` + `User::hasPermission` from `StaffRole`).  
Support can view CMS lists; cannot create/edit/publish.  
UI gates are secondary — APIs reject unauthorized calls with 403.

## Audit

`AuditLogger` records: page create/update/publish/archive/restore/reject/duplicate, global section changes, preview issue/revoke, media upload/delete, nav/form mutations, schedule cancel.

## Preview isolation

- Tokens stored as SHA-256 hashes only
- TTL + revoke support
- Always `noindex`
- Does not require page to be published
- Public slug API continues to 404 drafts

## Media

- MIME allowlist: jpeg/png/webp/gif
- Size cap via `shopmind.cms.media_max_bytes`
- Soft delete; blocks deletion when referenced by published pages unless `force`

## Forms

- Honeypot field
- Per-IP rate limit (cache)
- Payload whitelisted to defined fields
- IP stored hashed
- Throttle middleware on public submit

## Content safety

- Reserved slug collision prevention for commerce routes
- Registry strips commerce authority keys from section JSON
- URL/email field validation on forms
- Optimistic concurrency (409) reduces lost updates

## Maker-checker

`CMS_REQUIRE_APPROVAL=true` (default): publish requires approved (or scheduled re-entry) workflow. Reject returns work to draft.
