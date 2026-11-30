<?php

namespace Database\Seeders;

use App\Models\CmsGlobalSection;
use App\Models\User;
use App\Services\Cms\CmsGlobalSectionService;
use Illuminate\Database\Seeder;

class CmsGlobalSectionsSeeder extends Seeder
{
    public function run(): void
    {
        $service = app(CmsGlobalSectionService::class);
        $actor = User::query()->where('staff_role', 'admin')->first()
            ?? User::query()->whereNotNull('staff_role')->first();
        if (! $actor) {
            return;
        }

        if (! CmsGlobalSection::query()->where('key', 'site-announcement')->exists()) {
            $service->create([
                'key' => 'site-announcement',
                'type' => 'announcement_bar',
                'locale' => 'en',
                'layout_variant' => 'utility',
                'is_enabled' => true,
                'content' => [
                    'message' => 'Complimentary climate-controlled delivery on orders over ৳5,000',
                    'cta' => ['label' => 'Ask ShopMind AI', 'href' => '/ai'],
                ],
            ], $actor);
        }

        if (! CmsGlobalSection::query()->where('key', 'footer-concierge-cta')->exists()) {
            $service->create([
                'key' => 'footer-concierge-cta',
                'type' => 'global_footer_cta',
                'locale' => 'en',
                'layout_variant' => 'bar',
                'is_enabled' => true,
                'content' => [
                    'headline' => 'Need tailored recommendations?',
                    'cta' => ['label' => 'Launch AI Advisor', 'href' => '/ai'],
                ],
            ], $actor);
        }

        $this->command?->info('Seeded draft CMS global sections (unpublished)');
    }
}
