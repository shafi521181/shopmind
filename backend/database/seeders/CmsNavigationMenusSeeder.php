<?php

namespace Database\Seeders;

use App\Models\CmsNavigationMenu;
use App\Models\User;
use App\Services\Cms\CmsNavigationService;
use Illuminate\Database\Seeder;

/**
 * Checkpoint G — draft/published-ready header + footer menus with nested Categories children.
 * Sets is_published=false by default so storefront keeps code nav until Admin publishes.
 */
class CmsNavigationMenusSeeder extends Seeder
{
    public function run(): void
    {
        $nav = app(CmsNavigationService::class);
        $actor = User::query()->where('staff_role', 'admin')->first()
            ?? User::query()->whereNotNull('staff_role')->first();

        if (! $actor) {
            $this->command?->warn('No staff user — skip nav seed');

            return;
        }

        $header = $nav->upsertMenu([
            'location' => 'header',
            'name' => 'Primary header',
            'locale' => 'en',
            'is_published' => false,
        ], $actor);

        if ($header->items()->count() === 0) {
            $shop = $nav->addItem($header, ['label' => 'Shop', 'link_type' => 'url', 'link_value' => '/shop', 'sort_order' => 0], $actor);
            $cats = $nav->addItem($header, ['label' => 'Categories', 'link_type' => 'url', 'link_value' => '/categories', 'sort_order' => 1], $actor);
            $nav->addItem($header, [
                'label' => 'Fashion & Silks',
                'link_type' => 'url',
                'link_value' => '/categories/fashion-silks',
                'parent_id' => $cats->id,
                'sort_order' => 0,
            ], $actor);
            $nav->addItem($header, [
                'label' => 'Audio & Tech',
                'link_type' => 'url',
                'link_value' => '/categories/audio-tech',
                'parent_id' => $cats->id,
                'sort_order' => 1,
            ], $actor);
            $nav->addItem($header, ['label' => 'New Arrivals', 'link_type' => 'url', 'link_value' => '/shop?sort=newest', 'sort_order' => 2], $actor);
            $nav->addItem($header, ['label' => 'Best Sellers', 'link_type' => 'url', 'link_value' => '/shop?sort=best_selling', 'sort_order' => 3], $actor);
            $nav->addItem($header, ['label' => 'Deals', 'link_type' => 'url', 'link_value' => '/deals', 'sort_order' => 4], $actor);
            $nav->addItem($header, ['label' => 'Brands', 'link_type' => 'url', 'link_value' => '/brands', 'sort_order' => 5], $actor);
            unset($shop);
        }

        $footer = $nav->upsertMenu([
            'location' => 'footer',
            'name' => 'Footer',
            'locale' => 'en',
            'is_published' => false,
        ], $actor);

        if ($footer->items()->count() === 0) {
            $shopGroup = $nav->addItem($footer, ['label' => 'Shop', 'link_type' => 'url', 'link_value' => '/shop', 'sort_order' => 0], $actor);
            $nav->addItem($footer, ['label' => 'All products', 'link_type' => 'url', 'link_value' => '/shop', 'parent_id' => $shopGroup->id, 'sort_order' => 0], $actor);
            $nav->addItem($footer, ['label' => 'Categories', 'link_type' => 'url', 'link_value' => '/categories', 'parent_id' => $shopGroup->id, 'sort_order' => 1], $actor);
            $helpGroup = $nav->addItem($footer, ['label' => 'Help', 'link_type' => 'url', 'link_value' => '/help', 'sort_order' => 1], $actor);
            $nav->addItem($footer, ['label' => 'Help center', 'link_type' => 'url', 'link_value' => '/help', 'parent_id' => $helpGroup->id, 'sort_order' => 0], $actor);
            $nav->addItem($footer, ['label' => 'Contact', 'link_type' => 'url', 'link_value' => '/contact', 'parent_id' => $helpGroup->id, 'sort_order' => 1], $actor);
        }

        $this->command?->info('Seeded CMS navigation menus (unpublished)');
    }
}
