<?php

namespace Database\Seeders;

use App\Enums\CmsWorkflowStatus;
use App\Models\CmsPage;
use App\Models\User;
use App\Services\Cms\CmsPageService;
use Illuminate\Database\Seeder;

/** Draft CMS blocks injected above /shop when published (slug shop-editorial). */
class CmsShopEditorialSeeder extends Seeder
{
    public function run(): void
    {
        $service = app(CmsPageService::class);
        $actor = User::query()->where('staff_role', 'admin')->first()
            ?? User::query()->whereNotNull('staff_role')->first();

        $page = CmsPage::query()->where('slug', 'shop-editorial')->where('locale', 'en')->first();
        if ($page && $page->status === 'published' && $page->workflow_status === CmsWorkflowStatus::Published->value) {
            $this->command?->warn('Skipping published shop-editorial');

            return;
        }

        if (! $page) {
            $page = $service->create([
                'title' => 'Shop editorial',
                'slug' => 'shop-editorial',
                'locale' => 'en',
                'template' => 'shop',
                'seo_title' => 'Shop editorial',
                'seo_description' => 'Optional merchandising above the catalog.',
                'noindex' => true,
                'meta' => ['seed' => 'checkpoint_g'],
            ], $actor);
        }

        $sections = [
            [
                'key' => 'shop_promo',
                'type' => 'promo_banner',
                'layout_variant' => 'wide',
                'content' => [
                    'headline' => 'Curated vault',
                    'body' => 'Browse with filters — AI is optional.',
                    'cta' => ['label' => 'Ask AI', 'href' => '/ai'],
                ],
            ],
            [
                'key' => 'shop_ai_cta',
                'type' => 'ai_assistant_cta',
                'layout_variant' => 'inline',
                'content' => [
                    'headline' => 'Need a shortlist?',
                    'body' => 'Describe constraints — get verified catalog picks.',
                    'cta' => ['label' => 'Open assistant', 'href' => '/ai'],
                ],
            ],
        ];

        foreach ($sections as $i => $section) {
            $service->upsertSection(
                $page,
                $section['key'],
                $section['type'],
                $section['content'],
                $i,
                false,
                ['layout_variant' => $section['layout_variant'], 'is_enabled' => true],
                $actor
            );
        }

        $this->command?->info('Seeded draft shop-editorial CMS page');
    }
}
