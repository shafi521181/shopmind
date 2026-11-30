<?php

namespace Tests\Feature\Cms;

use App\Enums\CmsWorkflowStatus;
use App\Enums\StaffRole;
use App\Models\CmsGlobalSection;
use App\Models\CmsPage;
use App\Models\SeoRedirect;
use App\Models\User;
use Database\Seeders\CmsFormsSeeder;
use Database\Seeders\CmsHomepageSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class M5VisualCmsTest extends TestCase
{
    use RefreshDatabase;

    private function manager(): User
    {
        return User::factory()->staff(StaffRole::Manager)->create();
    }

    private function support(): User
    {
        return User::factory()->staff(StaffRole::Support)->create();
    }

    public function test_media_listing_includes_public_urls_and_sanitizes_html(): void
    {
        Storage::fake('public');
        $manager = $this->manager();
        $this->actingAs($manager);

        $file = UploadedFile::fake()->image('hero.jpg', 1200, 600);
        $this->post('/api/v1/staff/cms/media', [
            'file' => $file,
            'alt_text' => 'Banner',
        ])->assertCreated();

        $list = $this->getJson('/api/v1/staff/cms/media')->assertOk();
        $first = $list->json('data.data.0') ?? $list->json('data.0');
        $this->assertNotEmpty($first['url'] ?? null);

        $page = $this->postJson('/api/v1/staff/cms/pages', [
            'title' => 'Safe HTML',
            'slug' => 'safe-html',
            'locale' => 'en',
        ])->assertCreated()->json('data');

        $sec = $this->postJson("/api/v1/staff/cms/pages/{$page['id']}/sections", [
            'key' => 'rich',
            'type' => 'rich_text',
            'content' => [
                'headline' => 'Clean',
                'body' => '<p>Hello</p><script>alert(1)</script><a href="javascript:evil()">Click</a>',
                'cta' => ['label' => 'Safe', 'href' => 'javascript:bad()'],
            ],
        ])->assertOk()->json('data');

        $this->assertStringNotContainsString('<script>', (string) $sec['content']['body']);
        $this->assertSame('#', $sec['content']['cta']['href']);
    }

    public function test_batch_save_multi_locale_slug_and_og_seo_work(): void
    {
        $manager = $this->manager();
        $this->actingAs($manager);

        $en = $this->postJson('/api/v1/staff/cms/pages', [
            'title' => 'About EN',
            'slug' => 'about-m5',
            'locale' => 'en',
            'og_image_path' => '/storage/og-en.jpg',
        ])->assertCreated()->json('data');

        $bn = $this->postJson('/api/v1/staff/cms/pages', [
            'title' => 'About BN',
            'slug' => 'about-m5',
            'locale' => 'bn',
        ])->assertCreated()->json('data');

        $this->assertNotSame($en['id'], $bn['id']);

        $batch = $this->postJson("/api/v1/staff/cms/pages/{$en['id']}/sections/batch", [
            'lock_version' => $en['lock_version'],
            'sections' => [
                [
                    'key' => 'hero',
                    'type' => 'editorial_hero',
                    'sort_order' => 0,
                    'is_enabled' => true,
                    'content' => ['headline' => 'Updated Hero'],
                ],
                [
                    'key' => 'hidden-block',
                    'type' => 'rich_text',
                    'sort_order' => 1,
                    'is_enabled' => false,
                    'content' => ['body' => 'Should stay hidden'],
                ],
            ],
        ])->assertOk();

        $this->assertCount(2, $batch->json('data.sections'));

        $this->postJson("/api/v1/staff/cms/pages/{$en['id']}/submit")->assertOk();
        $this->postJson("/api/v1/staff/cms/pages/{$en['id']}/approve")->assertOk();
        $this->postJson("/api/v1/staff/cms/pages/{$en['id']}/publish")->assertOk();

        $public = $this->getJson('/api/v1/cms/pages/about-m5?locale=en')->assertOk();
        $this->assertCount(1, $public->json('data.page.sections'));
        $this->assertSame('/storage/og-en.jpg', $public->json('data.seo.og_image_path'));

        $preview = $this->postJson("/api/v1/staff/cms/pages/{$en['id']}/preview-token")->assertCreated();
        $this->assertStringStartsWith('/preview/cms?token=', $preview->json('data.preview_path'));
    }

    public function test_global_section_publish_and_rbac_isolation(): void
    {
        $support = $this->support();
        $manager = $this->manager();

        $this->actingAs($support);
        $this->getJson('/api/v1/staff/cms/articles')->assertOk();
        $this->postJson('/api/v1/staff/cms/pages', ['title' => 'Blocked', 'slug' => 'blocked'])->assertForbidden();

        $this->actingAs($manager);
        $global = $this->postJson('/api/v1/staff/cms/global-sections', [
            'key' => 'top-bar',
            'type' => 'announcement_bar',
            'locale' => 'en',
            'content' => ['message' => 'Draft announcement'],
        ])->assertCreated()->json('data');

        // Draft global section is NOT exposed publicly
        $this->getJson('/api/v1/cms/global-sections?locale=en')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->postJson("/api/v1/staff/cms/global-sections/{$global['id']}/publish")
            ->assertOk()
            ->assertJsonPath('data.status', CmsWorkflowStatus::Published->value);

        // Draft update after publish does NOT leak before republish
        $this->patchJson("/api/v1/staff/cms/global-sections/{$global['id']}", [
            'content' => ['message' => 'Unpublished draft change'],
        ])->assertOk();

        $this->getJson('/api/v1/cms/global-sections?locale=en')
            ->assertOk()
            ->assertJsonPath('data.0.content.message', 'Draft announcement');
    }

    public function test_redirects_crud_and_contact_form_seeder(): void
    {
        $manager = $this->manager();
        $this->actingAs($manager);

        $this->seed(CmsFormsSeeder::class);
        $this->postJson('/api/v1/cms/forms/contact/submit', [
            'payload' => ['email' => 'buyer@example.com', 'message' => 'Hello', 'website' => ''],
            'source_page' => '/help',
        ])->assertCreated();

        $redir = $this->postJson('/api/v1/staff/cms/redirects', [
            'from_path' => '/old-page',
            'to_path' => '/about',
            'status_code' => 301,
        ])->assertCreated()->json('data');

        $this->getJson('/api/v1/staff/cms/redirects')->assertOk();
        $this->patchJson("/api/v1/staff/cms/redirects/{$redir['id']}", ['is_active' => false])
            ->assertOk()
            ->assertJsonPath('data.is_active', false);
        $this->deleteJson("/api/v1/staff/cms/redirects/{$redir['id']}")->assertOk();
        $this->assertFalse(SeoRedirect::query()->whereKey($redir['id'])->exists());
    }

    public function test_homepage_seed_can_publish_and_rollback(): void
    {
        $manager = $this->manager();
        $this->actingAs($manager);
        $this->seed(CmsHomepageSeeder::class);

        $home = CmsPage::query()->where('slug', 'home')->where('locale', 'en')->firstOrFail();
        $this->postJson("/api/v1/staff/cms/pages/{$home->id}/submit")->assertOk();
        $this->postJson("/api/v1/staff/cms/pages/{$home->id}/approve")->assertOk();
        $this->postJson("/api/v1/staff/cms/pages/{$home->id}/publish")->assertOk();

        $this->getJson('/api/v1/cms/homepage?locale=en')
            ->assertOk()
            ->assertJsonPath('data.page.slug', 'home');

        $revisions = $this->getJson("/api/v1/staff/cms/pages/{$home->id}/revisions")->assertOk()->json('data');
        $this->assertNotEmpty($revisions);
        $this->postJson("/api/v1/staff/cms/pages/{$home->id}/rollback", [
            'version' => 1,
        ])->assertOk();
    }
}
