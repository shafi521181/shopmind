# Checkpoint H — CMS Acceptance

## Automated evidence

```text
cd backend
php artisan test --testsuite=Feature --filter=Cms
# EXIT=0 — 28 tests, 207 assertions
```

Covers: schema, section CRUD/order/visibility, publish gate, preview tokens, schedule, global sections, media/nav/forms RBAC, public page/nav/campaigns, homepage draft seed, rollback snapshot restore, publishable-type rejection.

## Workflow checklist

| Workflow | Status | Evidence |
|----------|--------|----------|
| Page create / duplicate / archive / restore | Pass | `CmsCheckpointCApiTest` |
| Section create / edit / delete / reorder / visibility | Pass | C + B tests |
| Section duplication | Pass (API) | C suite |
| Global sections attach/detach | Pass | C suite |
| Media selection | Pass (RBAC + API) | C suite |
| Draft save | Pass | Public page serves snapshot not draft |
| Preview token | Pass | Draft blocked without token |
| Approval / publish | Pass | Publishable gate + snapshot |
| Scheduling | Pass | Pending schedule + travel process |
| Revision rollback | Pass | Snapshot restore |
| Cache invalidation | Pass (wired) | `CmsStorefrontRevalidationService` + secret header |
| Navigation management | Pass | Public published menus only |
| Form management | Pass | contact / corporate_rfq |

## 31 publishable section types

Aligned across:

- `admin/.../publishableSections.ts` (length **31**, unit-tested)
- `backend` `shopmind.cms.publishable_section_types`
- Storefront `section-registry` renderers

Publish rejects enabled unknown types (`CmsPublishableSectionsTest`).

## Checkpoint H content fixes

| Item | Change |
|------|--------|
| Category editorial | Optional published `category-{slug}-editorial` |
| PDP editorial | Optional published `product-{slug}-editorial` below DOMAIN PDP |
| Journal body | `CmsArticleBody` + allowlist sanitizer |
| Promo trio | `promo_banner` `layout_variant=trio` + seed `items` |

## Gaps

- Manual Admin builder click-path not re-executed in this session (API + unit coverage only).
- Homepage seed remains **draft** until editors publish — intentional.
