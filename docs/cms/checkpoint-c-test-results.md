# Checkpoint C — Test Results

**Date:** 2026-11-17

## Migration

```
php artisan migrate --force --no-interaction
→ 2026_11_17_123100_add_cms_preview_tokens_checkpoint_c ... DONE
Exit code: 0
```

## Seeder

```
php artisan db:seed --class=CmsEditorialPagesSeeder --force
→ Seeded draft CMS page: about (en)
→ Seeded draft CMS page: journal (en)
→ Seeded draft CMS page: help (en)
Exit code: 0
```

Drafts only — not published.

## PHPUnit

```
php artisan test --filter=Cms

PASS  Tests\Feature\Api\V1\CmsPromotionsRewardsTest (5)
PASS  Tests\Feature\Cms\CmsCheckpointBSchemaTest (8)
PASS  Tests\Feature\Cms\CmsCheckpointCApiTest (8)
  ✓ page duplicate archive restore and reserved slug
  ✓ section reorder visibility delete and conflict
  ✓ registry schemas and reject workflow
  ✓ preview token not public without token and draft ok with token
  ✓ schedule process due with travel
  ✓ global section attach and detach
  ✓ media nav forms and rbac
  ✓ phase20 homepage workflow still works

Tests: 21 passed (177 assertions)
Exit code: 0
```

## Coverage map

| Area | Covered |
|------|---------|
| Page CRUD / duplicate / archive / restore | yes |
| Reserved slug | yes |
| Section reorder / visibility / delete / 409 | yes |
| Registry schemas / reject | yes |
| Preview auth isolation | yes |
| Schedule process + Carbon travel | yes |
| Global attach/detach | yes |
| Media / nav / forms / Support RBAC | yes |
| Phase 20 + Checkpoint B regression | yes |
