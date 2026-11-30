<?php

namespace Tests\Feature\Cms;

use App\Enums\StaffRole;
use App\Models\CmsPage;
use App\Models\User;
use Database\Seeders\CmsFormsSeeder;
use Database\Seeders\CmsHomepageSeeder;
use Database\Seeders\CmsNavigationMenusSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CmsCheckpointGHomepageSeedTest extends TestCase
{
    use RefreshDatabase;

    public function test_homepage_seed_is_draft_with_stitch_sections(): void
    {
        User::factory()->staff(StaffRole::Admin)->create();

        $this->seed(CmsHomepageSeeder::class);

        $page = CmsPage::query()->where('slug', 'home')->where('locale', 'en')->first();
        $this->assertNotNull($page);
        $this->assertSame('draft', $page->status);
        $this->assertGreaterThanOrEqual(14, $page->sections()->count());
        $this->assertTrue($page->sections()->where('key', 's02_hero')->where('type', 'hero_slider')->exists());
        $this->assertTrue($page->sections()->where('key', 's03_categories')->where('type', 'category_grid')->exists());
        $this->assertTrue($page->sections()->where('key', 's09_ai_picks')->where('type', 'ai_recommendation')->exists());

        $this->getJson('/api/v1/cms/pages/home')->assertNotFound();
    }

    public function test_nav_and_forms_seeders_are_idempotent(): void
    {
        User::factory()->staff(StaffRole::Admin)->create();
        $this->seed(CmsNavigationMenusSeeder::class);
        $this->seed(CmsNavigationMenusSeeder::class);
        $this->seed(CmsFormsSeeder::class);

        $this->getJson('/api/v1/cms/navigation/header')
            ->assertOk()
            ->assertJsonPath('data.menu', null);

        $this->postJson('/api/v1/cms/forms/corporate_rfq/submit', [
            'payload' => [
                'company_name' => 'Acme BD',
                'contact_name' => 'Nusrat',
                'email' => 'ops@acme.test',
                'phone' => '01712345678',
                'quantity' => 10,
                'product_notes' => 'Need bulk tea sets',
                'website' => '',
            ],
            'source_page' => '/corporate',
        ])->assertCreated();
    }
}
