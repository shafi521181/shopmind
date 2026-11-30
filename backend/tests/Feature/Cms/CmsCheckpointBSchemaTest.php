<?php

namespace Tests\Feature\Cms;

use App\Enums\CmsWorkflowStatus;
use App\Enums\StaffRole;
use App\Models\CmsGlobalSection;
use App\Models\CmsPage;
use App\Models\CmsPublicationSchedule;
use App\Models\CmsSection;
use App\Models\CmsSectionSchema;
use App\Models\User;
use App\Services\Cms\CmsPageService;
use App\Services\Cms\CmsSectionSchemaSync;
use App\Services\Cms\SectionRegistry;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class CmsCheckpointBSchemaTest extends TestCase
{
    use RefreshDatabase;

    public function test_checkpoint_b_tables_and_columns_exist(): void
    {
        foreach ([
            'cms_section_schemas',
            'cms_section_templates',
            'cms_global_sections',
            'cms_publication_schedules',
            'cms_media_assets',
            'cms_media_usages',
            'cms_navigation_menus',
            'cms_navigation_items',
            'cms_form_definitions',
            'cms_form_submissions',
        ] as $table) {
            $this->assertTrue(Schema::hasTable($table), "Missing table {$table}");
        }

        foreach (['schema_version', 'is_enabled', 'visibility', 'layout', 'style', 'data_source', 'layout_variant'] as $col) {
            $this->assertTrue(Schema::hasColumn('cms_sections', $col), "Missing cms_sections.{$col}");
        }

        foreach (['scheduled_publish_at', 'lock_version', 'published_snapshot', 'created_by'] as $col) {
            $this->assertTrue(Schema::hasColumn('cms_pages', $col), "Missing cms_pages.{$col}");
        }
    }

    public function test_phase20_section_upsert_remains_compatible(): void
    {
        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $this->actingAs($manager);

        $page = $this->postJson('/api/v1/staff/cms/pages', [
            'title' => 'About EN',
            'slug' => 'about',
            'locale' => 'en',
        ])->assertCreated()->json('data');

        $this->postJson("/api/v1/staff/cms/pages/{$page['id']}/sections", [
            'key' => 'hero',
            'type' => 'hero',
            'content' => ['headline' => 'Our story', 'inventory' => ['x' => 1]],
            'sort_order' => 0,
        ])->assertOk();

        $section = CmsSection::query()->where('cms_page_id', $page['id'])->first();
        $this->assertNotNull($section);
        $this->assertSame('hero_slider', $section->type);
        $this->assertTrue($section->is_enabled);
        $this->assertArrayNotHasKey('inventory', $section->content);
        $this->assertSame('Our story', $section->content['headline']);
        $this->assertSame(1, (int) $section->schema_version);
    }

    public function test_section_ordering_visibility_and_public_filtering(): void
    {
        $service = app(CmsPageService::class);
        $actor = User::factory()->staff(StaffRole::Manager)->create();

        $page = $service->create([
            'title' => 'Help Center',
            'slug' => 'help',
            'locale' => 'en',
        ], $actor);

        $a = $service->upsertSection($page, 'search', 'ai_search_banner', ['headline' => 'A'], 0, false, [], $actor);
        $b = $service->upsertSection($page, 'faq', 'faq', ['headline' => 'B', 'items' => []], 1, false, [], $actor);
        $c = $service->upsertSection($page, 'trust', 'trust_strip', ['items' => []], 2, false, [
            'is_enabled' => false,
        ], $actor);

        $service->reorderSections($page, [
            ['id' => $c->id, 'sort_order' => 0],
            ['id' => $a->id, 'sort_order' => 1],
            ['id' => $b->id, 'sort_order' => 2],
        ], $actor);

        $ordered = $page->fresh('sections')->sections->pluck('key')->all();
        $this->assertSame(['trust', 'search', 'faq'], $ordered);

        $service->submitForReview($page);
        $service->approve($page, $actor);
        $service->publish($page, $actor);

        $public = $service->publicBySlug('help', 'en');
        $this->assertCount(2, $public->sections);
        $this->assertFalse($public->sections->contains(fn ($s) => $s->key === 'trust'));
        $this->assertNotNull($page->fresh()->published_snapshot);
        $this->assertTrue($page->fresh()->published_snapshot['sections'] !== []);
    }

    public function test_rollback_restores_sections_from_snapshot(): void
    {
        $service = app(CmsPageService::class);
        $actor = User::factory()->staff(StaffRole::Manager)->create();

        $page = $service->create(['title' => 'Journal', 'slug' => 'journal', 'locale' => 'en'], $actor);
        $service->upsertSection($page, 'hero', 'editorial_hero', ['headline' => 'V1'], 0, false, [], $actor);

        $service->submitForReview($page);
        $service->approve($page, $actor);
        $published = $service->publish($page, $actor);
        $publishVersion = collect(app(\App\Services\Cms\CmsRevisionService::class)->history('page', $page->id))
            ->firstWhere('label', 'published')
            ?->version;

        $this->assertNotNull($publishVersion);

        $service->upsertSection($published, 'hero', 'editorial_hero', ['headline' => 'V2'], 0, false, [], $actor);
        $this->assertSame('V2', $page->fresh('sections')->sections->first()->content['headline']);

        $rolled = $service->rollback($page->fresh(), (int) $publishVersion, $actor);
        $this->assertSame(CmsWorkflowStatus::Draft->value, $rolled->workflow_status);
        $this->assertSame('V1', $rolled->sections->first()->content['headline']);
    }

    public function test_registry_sync_and_invalid_layout_variant(): void
    {
        $sync = app(CmsSectionSchemaSync::class);
        $count = $sync->sync();
        $this->assertGreaterThan(10, $count);
        $this->assertTrue(CmsSectionSchema::query()->where('type', 'hero_slider')->exists());

        $registry = app(SectionRegistry::class);
        $this->expectException(\App\Exceptions\DomainException::class);
        $registry->validatePayload('hero_slider', ['headline' => 'x'], [
            'layout_variant' => 'not_a_real_variant',
        ], strict: true);
    }

    public function test_schedule_publish_creates_pending_schedule_without_going_public(): void
    {
        $service = app(CmsPageService::class);
        $actor = User::factory()->staff(StaffRole::Manager)->create();

        $page = $service->create(['title' => 'About', 'slug' => 'about-scheduled', 'locale' => 'en'], $actor);
        $service->upsertSection($page, 'body', 'rich_text', ['body' => 'Hello'], 0, false, [], $actor);
        $service->submitForReview($page);
        $service->approve($page, $actor);

        $future = now('Asia/Dhaka')->addDay();
        $scheduled = $service->publish($page, $actor, $future);

        $this->assertSame(CmsWorkflowStatus::Scheduled->value, $scheduled->workflow_status);
        $this->assertSame('draft', $scheduled->status);
        $this->assertTrue(
            CmsPublicationSchedule::query()
                ->where('schedulable_type', 'page')
                ->where('schedulable_id', $page->id)
                ->where('status', 'pending')
                ->exists()
        );

        $this->expectException(\App\Exceptions\DomainException::class);
        $service->publicBySlug('about-scheduled', 'en');
    }

    public function test_global_section_reference_persists(): void
    {
        $actor = User::factory()->staff(StaffRole::Manager)->create();
        $global = CmsGlobalSection::query()->create([
            'key' => 'site_trust',
            'type' => 'trust_strip',
            'content' => ['items' => [['title' => 'Warranty']]],
            'created_by' => $actor->id,
            'updated_by' => $actor->id,
        ]);

        $service = app(CmsPageService::class);
        $page = $service->create(['title' => 'Home', 'slug' => 'home-global', 'locale' => 'en'], $actor);
        $section = $service->upsertSection($page, 'trust', 'trust_strip', [], 0, true, [
            'global_section_id' => $global->id,
        ], $actor);

        $this->assertSame($global->id, $section->global_section_id);
        $this->assertTrue($section->globalSection()->exists());
    }

    public function test_existing_cms_api_workflow_still_passes(): void
    {
        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $this->actingAs($manager);

        $page = $this->postJson('/api/v1/staff/cms/pages', [
            'title' => 'Home EN',
            'slug' => 'home',
            'locale' => 'en',
            'seo_title' => 'ShopMind Home',
        ])->assertCreated()->json('data');

        $this->postJson("/api/v1/staff/cms/pages/{$page['id']}/sections", [
            'key' => 'hero',
            'type' => 'hero',
            'content' => ['headline' => 'Welcome'],
            'is_homepage' => true,
        ])->assertOk();

        $this->postJson("/api/v1/staff/cms/pages/{$page['id']}/submit")->assertOk();
        $this->postJson("/api/v1/staff/cms/pages/{$page['id']}/approve")->assertOk();
        $this->postJson("/api/v1/staff/cms/pages/{$page['id']}/publish")->assertOk();

        $this->getJson('/api/v1/cms/pages/home?locale=en')->assertOk();
        $this->getJson('/api/v1/cms/homepage?locale=en')
            ->assertOk()
            ->assertJsonPath('data.sections.0.key', 'hero');
    }
}
