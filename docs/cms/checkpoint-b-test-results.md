# Checkpoint B — Test Results

**Date:** 2026-11-17  
**Environment:** Laravel backend (PHPUnit), `RefreshDatabase` for tests; additive migrate on configured development DB.

## Migration

```
php artisan migrate --force --no-interaction
→ 2026_11_17_061600_extend_cms_dynamic_sections_checkpoint_b ... DONE
Exit code: 0
```

## Schema sync

```
php artisan cms:sync-section-schemas
→ Synced 31 section schema definition(s).
Exit code: 0
```

## Test runs

### `CmsCheckpointBSchemaTest` (first isolated run)

```
PASS  Tests\Feature\Cms\CmsCheckpointBSchemaTest
✓ checkpoint b tables and columns exist
✓ phase20 section upsert remains compatible
✓ section ordering visibility and public filtering
✓ rollback restores sections from snapshot
✓ registry sync and invalid layout variant
✓ schedule publish creates pending schedule without going public
✓ global section reference persists
✓ existing cms api workflow still passes

Tests: 8 passed (55 assertions)
Duration: ~16.8s
Exit code: 0
```

### Full CMS filter (compat + Checkpoint B)

```
php artisan test --filter=Cms

PASS  Tests\Feature\Api\V1\CmsPromotionsRewardsTest
✓ cms page workflow publish rollback and public seo
✓ promotion engine ...
✓ loyalty gift card ...
✓ referral qualification ...
✓ support cannot manage cms or promotions

PASS  Tests\Feature\Cms\CmsCheckpointBSchemaTest
✓ (all 8 cases as above)

Tests: 13 passed (115 assertions)
Duration: ~3.7s
Exit code: 0
```

## Coverage mapped to Checkpoint B requirements

| Requirement | Test |
|-------------|------|
| Tables/columns exist | `test_checkpoint_b_tables_and_columns_exist` |
| Page + section create / Phase 20 API | `test_phase20_section_upsert_remains_compatible`, `test_existing_cms_api_workflow_still_passes` |
| Section ordering | `test_section_ordering_visibility_and_public_filtering` |
| Visibility / disabled filtering | same |
| Config validation (layout variant) | `test_registry_sync_and_invalid_layout_variant` |
| Revision + rollback with sections | `test_rollback_restores_sections_from_snapshot` |
| Publication state / schedule integrity | `test_schedule_publish_creates_pending_schedule_without_going_public` |
| Global section reference | `test_global_section_reference_persists` |
| Backward compatibility | Phase 20 workflow test + `CmsPromotionsRewardsTest` CMS case |

## Assertions of note

- Alias `hero` → stored type `hero_slider`; commerce key `inventory` stripped from content.
- Disabled section omitted from `publicBySlug`.
- Future `publish($at)` → `workflow_status=scheduled`, `status=draft`, pending schedule row; public fetch throws.
- Publish stores non-empty `published_snapshot.sections`.

## Failures

None.
