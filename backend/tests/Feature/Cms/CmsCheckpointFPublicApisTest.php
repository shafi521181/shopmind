<?php

namespace Tests\Feature\Cms;

use App\Enums\StaffRole;
use App\Models\Campaign;
use App\Models\User;
use App\Services\Cms\CmsNavigationService;
use App\Services\Cms\CmsPageService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CmsCheckpointFPublicApisTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_navigation_returns_only_published_menus(): void
    {
        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $nav = app(CmsNavigationService::class);

        $draft = $nav->upsertMenu([
            'location' => 'header',
            'name' => 'Header Draft',
            'locale' => 'en',
            'is_published' => false,
        ], $manager);
        $nav->addItem($draft, ['label' => 'Hidden', 'link_type' => 'url', 'link_value' => '/shop'], $manager);

        $this->getJson('/api/v1/cms/navigation/header')->assertOk()->assertJsonPath('data.menu', null);

        $published = $nav->upsertMenu([
            'location' => 'header',
            'name' => 'Header',
            'locale' => 'en',
            'is_published' => true,
        ], $manager);
        // updateOrCreate keeps prior items — disable leftover draft item
        foreach ($published->items as $item) {
            $nav->updateItem($item, ['is_enabled' => false], $manager);
        }
        $nav->addItem($published->fresh(), [
            'label' => 'Shop',
            'link_type' => 'url',
            'link_value' => '/shop',
            'is_enabled' => true,
        ], $manager);
        $nav->addItem($published->fresh(), [
            'label' => 'Off',
            'link_type' => 'url',
            'link_value' => '/off',
            'is_enabled' => false,
        ], $manager);

        $res = $this->getJson('/api/v1/cms/navigation/header')->assertOk();
        $items = $res->json('data.menu.items');
        $this->assertCount(1, $items);
        $this->assertSame('Shop', $items[0]['label']);
    }

    public function test_public_active_campaigns_exclude_expired(): void
    {
        Campaign::query()->create([
            'name' => 'Live Flash',
            'slug' => 'live-flash',
            'status' => 'active',
            'workflow_status' => 'approved',
            'is_flash_sale' => true,
            'starts_at' => now()->subDay(),
            'ends_at' => now()->addDay(),
            'meta' => ['headline' => 'Flash'],
        ]);
        Campaign::query()->create([
            'name' => 'Expired',
            'slug' => 'expired',
            'status' => 'active',
            'workflow_status' => 'approved',
            'is_flash_sale' => true,
            'starts_at' => now()->subDays(5),
            'ends_at' => now()->subDay(),
        ]);

        $res = $this->getJson('/api/v1/promotions/campaigns/active?flash_only=1')->assertOk();
        $rows = $res->json('data');
        $this->assertCount(1, $rows);
        $this->assertSame('Live Flash', $rows[0]['name']);
        $this->assertArrayNotHasKey('rules', $rows[0]);
    }

    public function test_public_page_serves_published_snapshot_not_draft_edits(): void
    {
        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $service = app(CmsPageService::class);

        $page = $service->create(['title' => 'Home', 'slug' => 'home', 'locale' => 'en'], $manager);
        $service->upsertSection($page, 'hero', 'editorial_hero', ['headline' => 'Published Hero'], 0, true, [], $manager);
        $service->submitForReview($page);
        $service->approve($page->fresh(), $manager);
        $service->publish($page->fresh('sections'), $manager);

        $service->upsertSection($page->fresh(), 'hero', 'editorial_hero', ['headline' => 'Draft Only'], 0, true, [], $manager);

        $public = $this->getJson('/api/v1/cms/pages/home')->assertOk();
        $sections = $public->json('data.page.sections') ?? $public->json('data.sections');
        $this->assertNotEmpty($sections);
        $headline = $sections[0]['content']['headline'] ?? null;
        $this->assertSame('Published Hero', $headline);
    }
}
