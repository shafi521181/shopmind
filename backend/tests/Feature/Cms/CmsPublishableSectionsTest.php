<?php

namespace Tests\Feature\Cms;

use App\Enums\StaffRole;
use App\Models\User;
use App\Services\Cms\CmsPageService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CmsPublishableSectionsTest extends TestCase
{
    use RefreshDatabase;

    public function test_publish_rejects_enabled_sections_without_storefront_renderer(): void
    {
        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $service = app(CmsPageService::class);

        $page = $service->create(['title' => 'Home', 'slug' => 'home-blocked', 'locale' => 'en'], $manager);
        // Unknown type outside allowlist must still be rejected
        $service->upsertSection($page, 'ghost', 'not_a_real_section_type_xyz', ['headline' => 'X'], 0, false, [
            'is_enabled' => true,
        ], $manager);

        $page = $page->fresh('sections');
        $this->assertTrue($page->sections->contains(fn ($s) => $s->type === 'not_a_real_section_type_xyz' && $s->is_enabled));

        $service->submitForReview($page);
        $service->approve($page->fresh(), $manager);

        try {
            $service->publish($page->fresh('sections'), $manager);
            $this->fail('Expected DomainException for unpublishable section');
        } catch (\App\Exceptions\DomainException $e) {
            $this->assertSame('cms_unpublishable_sections', $e->errorCode());
        }
    }

    public function test_publish_allows_publishable_types(): void
    {
        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $this->actingAs($manager);

        $page = $this->postJson('/api/v1/staff/cms/pages', [
            'title' => 'About Pub',
            'slug' => 'about-pub',
            'locale' => 'en',
        ])->assertCreated()->json('data');

        $this->postJson("/api/v1/staff/cms/pages/{$page['id']}/sections", [
            'key' => 'hero',
            'type' => 'editorial_hero',
            'content' => ['headline' => 'Hello'],
        ])->assertOk();

        $this->postJson("/api/v1/staff/cms/pages/{$page['id']}/submit")->assertOk();
        $this->postJson("/api/v1/staff/cms/pages/{$page['id']}/approve")->assertOk();
        $this->postJson("/api/v1/staff/cms/pages/{$page['id']}/publish")->assertOk();
    }
}
