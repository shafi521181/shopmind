<?php

namespace Tests\Feature\Cms;

use App\Enums\CmsWorkflowStatus;
use App\Enums\StaffRole;
use App\Models\CmsFormDefinition;
use App\Models\CmsGlobalSection;
use App\Models\CmsNavigationMenu;
use App\Models\CmsPage;
use App\Models\CmsPublicationSchedule;
use App\Models\CmsSection;
use App\Models\User;
use App\Services\Cms\CmsPageService;
use App\Services\Cms\CmsPublicationScheduleService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class CmsCheckpointCApiTest extends TestCase
{
    use RefreshDatabase;

    private function manager(): User
    {
        return User::factory()->staff(StaffRole::Manager)->create();
    }

    public function test_page_duplicate_archive_restore_and_reserved_slug(): void
    {
        $manager = $this->manager();
        $this->actingAs($manager);

        $page = $this->postJson('/api/v1/staff/cms/pages', [
            'title' => 'About',
            'slug' => 'about',
            'locale' => 'en',
        ])->assertCreated()->json('data');

        $this->postJson('/api/v1/staff/cms/pages', [
            'title' => 'Shop collision',
            'slug' => 'shop',
            'locale' => 'en',
        ])->assertStatus(422)->assertJsonPath('code', 'cms_slug_reserved');

        $dup = $this->postJson("/api/v1/staff/cms/pages/{$page['id']}/duplicate")
            ->assertCreated()
            ->json('data');
        $this->assertSame('draft', $dup['status']);
        $this->assertStringContainsString('copy', $dup['slug']);

        $this->postJson("/api/v1/staff/cms/pages/{$page['id']}/archive")->assertOk()
            ->assertJsonPath('data.workflow_status', CmsWorkflowStatus::Archived->value);

        $this->postJson("/api/v1/staff/cms/pages/{$page['id']}/restore")->assertOk()
            ->assertJsonPath('data.workflow_status', CmsWorkflowStatus::Draft->value);
    }

    public function test_section_reorder_visibility_delete_and_conflict(): void
    {
        $manager = $this->manager();
        $this->actingAs($manager);
        $service = app(CmsPageService::class);
        $page = $service->create(['title' => 'Help', 'slug' => 'help', 'locale' => 'en'], $manager);
        $a = $service->upsertSection($page, 'a', 'rich_text', ['body' => 'A'], 0, false, [], $manager);
        $b = $service->upsertSection($page, 'b', 'faq_accordion', ['items' => []], 1, false, [], $manager);

        $this->postJson("/api/v1/staff/cms/pages/{$page->id}/sections/reorder", [
            'sections' => [
                ['id' => $b->id, 'sort_order' => 0],
                ['id' => $a->id, 'sort_order' => 1],
            ],
            'lock_version' => $page->fresh()->lock_version,
        ])->assertOk();

        $keys = CmsSection::query()->where('cms_page_id', $page->id)->orderBy('sort_order')->pluck('key')->all();
        $this->assertSame(['b', 'a'], $keys);

        $this->postJson("/api/v1/staff/cms/pages/{$page->id}/sections/{$a->id}/visibility", [
            'visibility' => ['desktop' => true, 'mobile' => false],
        ])->assertOk()->assertJsonPath('data.visibility.mobile', false);

        $this->postJson("/api/v1/staff/cms/pages/{$page->id}/sections/{$a->id}/enable", [
            'is_enabled' => false,
        ])->assertOk()->assertJsonPath('data.is_enabled', false);

        $this->postJson("/api/v1/staff/cms/pages/{$page->id}/sections/reorder", [
            'sections' => [['id' => $a->id, 'sort_order' => 0]],
            'lock_version' => 1,
        ])->assertStatus(409)->assertJsonPath('code', 'cms_version_conflict');

        $this->deleteJson("/api/v1/staff/cms/pages/{$page->id}/sections/{$b->id}")->assertOk();
        $this->assertFalse(CmsSection::query()->whereKey($b->id)->exists());
    }

    public function test_registry_schemas_and_reject_workflow(): void
    {
        $manager = $this->manager();
        $this->actingAs($manager);

        $schemas = $this->getJson('/api/v1/staff/cms/section-schemas')->assertOk()->json('data');
        $this->assertGreaterThan(20, count($schemas));

        $page = $this->postJson('/api/v1/staff/cms/pages', [
            'title' => 'Journal', 'slug' => 'journal', 'locale' => 'en',
        ])->assertCreated()->json('data');

        $this->postJson("/api/v1/staff/cms/pages/{$page['id']}/submit")->assertOk();
        $this->postJson("/api/v1/staff/cms/pages/{$page['id']}/reject", ['reason' => 'Needs edits'])
            ->assertOk()
            ->assertJsonPath('data.workflow_status', 'draft');
    }

    public function test_preview_token_not_public_without_token_and_draft_ok_with_token(): void
    {
        $manager = $this->manager();
        $this->actingAs($manager);
        $page = app(CmsPageService::class)->create(['title' => 'About Draft', 'slug' => 'about-draft', 'locale' => 'en'], $manager);

        $this->getJson('/api/v1/cms/pages/about-draft?locale=en')->assertStatus(404);

        $token = $this->postJson("/api/v1/staff/cms/pages/{$page->id}/preview-token", [
            'device' => 'mobile',
        ])->assertCreated()->json('data.token');

        $this->getJson('/api/v1/cms/preview?token='.$token)
            ->assertOk()
            ->assertJsonPath('data.is_preview', true)
            ->assertJsonPath('data.noindex', true)
            ->assertJsonPath('data.seo.robots', 'noindex,nofollow');
    }

    public function test_schedule_process_due_with_travel(): void
    {
        $manager = $this->manager();
        $service = app(CmsPageService::class);
        $page = $service->create(['title' => 'Sched', 'slug' => 'sched-page', 'locale' => 'en'], $manager);
        $service->upsertSection($page, 'body', 'rich_text', ['body' => 'Hi'], 0, false, [], $manager);
        $service->submitForReview($page);
        $service->approve($page, $manager);

        $future = now()->addHours(2);
        $scheduled = $service->publish($page, $manager, $future);
        $this->assertSame(CmsWorkflowStatus::Scheduled->value, $scheduled->workflow_status);
        $this->assertTrue(
            CmsPublicationSchedule::query()
                ->where('schedulable_id', $page->id)
                ->where('status', 'pending')
                ->exists()
        );

        Carbon::setTestNow($future->copy()->addMinute());
        $result = app(CmsPublicationScheduleService::class)->processDue(now());
        $scheduleStatus = CmsPublicationSchedule::query()->where('schedulable_id', $page->id)->first();
        Carbon::setTestNow();

        $this->assertSame(
            1,
            $result['processed'],
            'processDue result='.json_encode($result).' schedule='.json_encode($scheduleStatus?->toArray())
        );
        $this->assertSame('published', $page->fresh()->status);
        $this->assertSame('done', $scheduleStatus?->status);
    }

    public function test_global_section_attach_and_detach(): void
    {
        $manager = $this->manager();
        $this->actingAs($manager);

        $global = $this->postJson('/api/v1/staff/cms/global-sections', [
            'key' => 'site_trust',
            'type' => 'trust_strip',
            'content' => ['items' => [['title' => 'Warranty']]],
        ])->assertCreated()->json('data');

        $page = $this->postJson('/api/v1/staff/cms/pages', [
            'title' => 'Home G', 'slug' => 'home-g', 'locale' => 'en',
        ])->assertCreated()->json('data');

        $section = $this->postJson("/api/v1/staff/cms/global-sections/{$global['id']}/attach", [
            'page_id' => $page['id'],
            'key' => 'trust',
            'sort_order' => 0,
        ])->assertCreated()->json('data');

        $this->assertSame($global['id'], $section['global_section_id']);

        $detached = $this->postJson("/api/v1/staff/cms/sections/{$section['id']}/detach-global")
            ->assertOk()
            ->json('data');
        $this->assertNull($detached['global_section_id']);
        $this->assertNotEmpty($detached['content']['items'] ?? []);
    }

    public function test_media_nav_forms_and_rbac(): void
    {
        Storage::fake('public');
        $manager = $this->manager();
        $this->actingAs($manager);

        $file = UploadedFile::fake()->image('hero.jpg', 100, 80);
        $asset = $this->post('/api/v1/staff/cms/media', [
            'file' => $file,
            'alt_text' => 'Hero',
        ], ['Accept' => 'application/json'])->assertCreated()->json('data');
        $this->assertSame('Hero', $asset['alt_text']);

        $menu = $this->postJson('/api/v1/staff/cms/navigation', [
            'location' => 'header',
            'name' => 'Header',
            'locale' => 'en',
        ])->assertOk()->json('data');

        $item = $this->postJson("/api/v1/staff/cms/navigation/{$menu['id']}/items", [
            'label' => 'Shop',
            'link_type' => 'route',
            'link_value' => '/shop',
        ])->assertCreated()->json('data');

        $this->assertInstanceOf(CmsNavigationMenu::class, CmsNavigationMenu::query()->find($menu['id']));
        $this->assertSame('Shop', $item['label']);

        $this->postJson('/api/v1/staff/cms/forms', [
            'key' => 'contact',
            'name' => 'Contact',
            'fields' => [
                ['name' => 'email', 'type' => 'email', 'required' => true],
                ['name' => 'message', 'type' => 'text', 'required' => true, 'max' => 500],
            ],
            'settings' => ['honeypot_field' => 'website'],
        ])->assertOk();

        $this->postJson('/api/v1/cms/forms/contact/submit', [
            'payload' => ['email' => 'a@b.com', 'message' => 'Hi', 'website' => 'http://spam'],
        ])->assertStatus(422);

        $this->postJson('/api/v1/cms/forms/contact/submit', [
            'payload' => ['email' => 'a@b.com', 'message' => 'Hi'],
            'source_page' => '/contact',
        ])->assertCreated();

        $support = User::factory()->staff(StaffRole::Support)->create();
        $this->actingAs($support);
        $this->getJson('/api/v1/staff/cms/pages')->assertOk();
        $this->postJson('/api/v1/staff/cms/pages', ['title' => 'X', 'slug' => 'x-page'])->assertForbidden();
    }

    public function test_phase20_homepage_workflow_still_works(): void
    {
        $manager = $this->manager();
        $this->actingAs($manager);

        $page = $this->postJson('/api/v1/staff/cms/pages', [
            'title' => 'Home EN',
            'slug' => 'home',
            'locale' => 'en',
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
        $this->getJson('/api/v1/cms/homepage?locale=en')->assertOk()->assertJsonPath('data.sections.0.key', 'hero');
    }
}
