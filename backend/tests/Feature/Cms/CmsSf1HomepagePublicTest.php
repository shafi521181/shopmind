<?php

namespace Tests\Feature\Cms;

use App\Enums\StaffRole;
use App\Models\User;
use App\Services\Cms\CmsPageService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * CMS-SF-1 — published homepage public API; draft never leaks.
 */
class CmsSf1HomepagePublicTest extends TestCase
{
    use RefreshDatabase;

    public function test_unpublished_homepage_returns_empty_public_payload(): void
    {
        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $service = app(CmsPageService::class);

        $page = $service->create(['title' => 'Home', 'slug' => 'home', 'locale' => 'en'], $manager);
        $service->upsertSection(
            $page,
            'hero',
            'hero_slider',
            ['headline' => 'Draft Only Hero', 'eyebrow' => 'Secret'],
            0,
            true,
            [],
            $manager
        );

        $this->getJson('/api/v1/cms/homepage?locale=en')
            ->assertOk()
            ->assertJsonPath('data.page', null)
            ->assertJsonPath('data.sections', []);
    }

    public function test_published_homepage_orders_enabled_sections_and_hides_disabled(): void
    {
        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $service = app(CmsPageService::class);

        $page = $service->create(['title' => 'Home', 'slug' => 'home', 'locale' => 'en'], $manager);
        $service->upsertSection(
            $page,
            'hero',
            'hero_slider',
            ['headline' => 'Published Hero', 'eyebrow' => 'Live'],
            1,
            true,
            ['is_enabled' => true],
            $manager
        );
        $service->upsertSection(
            $page,
            'teaser',
            'announcement_bar',
            ['message' => 'Published teaser'],
            0,
            true,
            ['is_enabled' => true],
            $manager
        );
        $service->upsertSection(
            $page,
            'hidden',
            'promo_banner',
            ['items' => [['title' => 'Hidden', 'href' => '/deals']]],
            2,
            true,
            ['is_enabled' => false],
            $manager
        );

        $service->submitForReview($page);
        $service->approve($page->fresh(), $manager);
        $service->publish($page->fresh('sections'), $manager);

        // Draft edit after publish must not leak
        $service->upsertSection(
            $page->fresh(),
            'hero',
            'hero_slider',
            ['headline' => 'Draft Leak', 'eyebrow' => 'Nope'],
            1,
            true,
            ['is_enabled' => true],
            $manager
        );

        $response = $this->getJson('/api/v1/cms/homepage?locale=en')->assertOk();
        $sections = $response->json('data.sections');
        $this->assertIsArray($sections);
        $keys = array_column($sections, 'key');
        $this->assertSame(['teaser', 'hero'], $keys);
        $this->assertSame('Published Hero', $sections[1]['content']['headline'] ?? null);
        $this->assertNotContains('hidden', $keys);
    }

    public function test_mobile_device_filters_visibility_on_homepage(): void
    {
        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $service = app(CmsPageService::class);

        $page = $service->create(['title' => 'Home', 'slug' => 'home', 'locale' => 'en'], $manager);
        $service->upsertSection(
            $page,
            'desktop_only',
            'trust_strip',
            ['items' => [['title' => 'Desktop trust']]],
            0,
            true,
            ['visibility' => ['desktop' => true, 'mobile' => false]],
            $manager
        );
        $service->upsertSection(
            $page,
            'both',
            'announcement_bar',
            ['message' => 'All devices'],
            1,
            true,
            ['visibility' => ['desktop' => true, 'mobile' => true]],
            $manager
        );

        $service->submitForReview($page);
        $service->approve($page->fresh(), $manager);
        $service->publish($page->fresh('sections'), $manager);

        $mobile = $this->getJson('/api/v1/cms/homepage?locale=en&device=mobile')->assertOk();
        $this->assertSame(['both'], array_column($mobile->json('data.sections'), 'key'));

        $desktop = $this->getJson('/api/v1/cms/homepage?locale=en&device=desktop')->assertOk();
        $this->assertSame(['desktop_only', 'both'], array_column($desktop->json('data.sections'), 'key'));
    }
}
