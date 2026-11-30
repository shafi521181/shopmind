<?php

namespace Database\Seeders;

use App\Enums\CmsWorkflowStatus;
use App\Models\CmsPage;
use App\Models\User;
use App\Services\Cms\CmsPageService;
use Illuminate\Database\Seeder;

/**
 * Checkpoint G — idempotent draft homepage matching Stitch 01.Homepage 14 sections.
 * Never publishes. Skips when home is already published.
 */
class CmsHomepageSeeder extends Seeder
{
    public function run(): void
    {
        $service = app(CmsPageService::class);
        $actor = User::query()->where('staff_role', 'admin')->first()
            ?? User::query()->whereNotNull('staff_role')->first();

        $page = CmsPage::query()->where('slug', 'home')->where('locale', 'en')->first();

        if ($page && $page->status === 'published' && $page->workflow_status === CmsWorkflowStatus::Published->value) {
            $this->command?->warn('Skipping published homepage (home/en)');

            return;
        }

        if (! $page) {
            $page = $service->create([
                'title' => 'Homepage',
                'slug' => 'home',
                'locale' => 'en',
                'template' => 'home',
                'seo_title' => 'ShopMind AI — Less browsing. Better decisions. Faster shopping.',
                'seo_description' => 'Premium AI-first single-vendor eCommerce for Bangladesh.',
                'noindex' => true,
                'meta' => [
                    'seed' => 'checkpoint_g',
                    'design_source' => '01.Homepage.html',
                    'publication_checklist' => [
                        'Review all 14 sections in visual builder',
                        'Confirm catalog rails return live products',
                        'Approve then publish — never auto-publish from seed',
                    ],
                ],
            ], $actor);
        } else {
            $page = $service->update($page, [
                'title' => 'Homepage',
                'template' => 'home',
                'seo_title' => 'ShopMind AI — Less browsing. Better decisions. Faster shopping.',
                'seo_description' => 'Premium AI-first single-vendor eCommerce for Bangladesh.',
                'lock_version' => $page->lock_version,
            ], $actor);
        }

        foreach ($this->sections() as $index => $section) {
            $service->upsertSection(
                $page,
                $section['key'],
                $section['type'],
                $section['content'],
                $index,
                true,
                [
                    'layout_variant' => $section['layout_variant'] ?? null,
                    'data_source' => $section['data_source'] ?? null,
                    'is_enabled' => true,
                    'visibility' => ['desktop' => true, 'mobile' => true],
                ],
                $actor
            );
        }

        $this->command?->info('Seeded draft CMS homepage (home/en) — NOT published');
    }

    /**
     * Stitch 01–14 + final CTA. Order matches Design/01.Homepage.html.
     *
     * @return list<array<string, mixed>>
     */
    private function sections(): array
    {
        return [
            [
                'key' => 's01_concierge',
                'type' => 'announcement_bar',
                'layout_variant' => 'utility',
                'content' => [
                    'message' => 'Welcome — curated finds with optional AI guidance',
                    'cta' => ['label' => 'Ask ShopMind AI', 'href' => '/ai'],
                ],
            ],
            [
                'key' => 's02_hero',
                'type' => 'hero_slider',
                'layout_variant' => 'full_bleed',
                'content' => [
                    'eyebrow' => 'ShopMind AI',
                    'headline' => 'Less browsing. Better decisions.',
                    'subheadline' => 'Discover curated multi-category products with or without AI.',
                    'slides' => [
                        [
                            'headline' => 'Less browsing. Better decisions.',
                            'body' => 'Discover curated multi-category products with or without AI.',
                            'imageUrl' => '',
                            'imageAlt' => 'Homepage hero slide 1',
                            'cta' => ['label' => 'Shop', 'href' => '/shop'],
                        ],
                    ],
                    'autoplay' => true,
                    'interval_ms' => 6000,
                ],
            ],
            [
                'key' => 's03_categories',
                'type' => 'category_grid',
                'layout_variant' => 'bento',
                'data_source' => ['type' => 'homepage_categories'],
                'content' => [
                    'headline' => 'Explore What You Love',
                    'subtitle' => 'Distinct universes of craft, electronics, and self-care.',
                ],
            ],
            [
                'key' => 's04_flash',
                'type' => 'flash_deals',
                'layout_variant' => 'grid',
                'data_source' => ['type' => 'active_deals'],
                'content' => [
                    'headline' => 'Limited-Time Finds',
                    'cta' => ['label' => 'View all deals', 'href' => '/deals'],
                ],
            ],
            [
                'key' => 's05_featured',
                'type' => 'product_rail',
                'layout_variant' => 'grid',
                'data_source' => ['type' => 'featured'],
                'content' => [
                    'headline' => 'The Edit — Featured Picks',
                    'limit' => 8,
                    'cta' => ['label' => 'Shop all', 'href' => '/shop'],
                ],
            ],
            [
                'key' => 's06_promo_trio',
                'type' => 'promo_banner',
                'layout_variant' => 'trio',
                'content' => [
                    'headline' => 'Seasonal collections',
                    'items' => [
                        [
                            'id' => 'dominant',
                            'layout' => 'dominant',
                            'eyebrow' => 'Campaign',
                            'title' => 'Fashion edit',
                            'description' => 'Editorial merchandising — offers confirm in cart.',
                            'href' => '/deals',
                            'ctaLabel' => 'Explore',
                            'imageUrl' => '/placeholders/product.svg',
                            'imageAlt' => 'Fashion campaign',
                        ],
                        [
                            'id' => 'support-1',
                            'layout' => 'supporting',
                            'eyebrow' => 'Audio',
                            'title' => 'Listening room',
                            'href' => '/categories/audio-tech',
                            'ctaLabel' => 'Shop',
                            'imageUrl' => '/placeholders/product.svg',
                            'imageAlt' => 'Audio campaign',
                        ],
                        [
                            'id' => 'support-2',
                            'layout' => 'supporting',
                            'eyebrow' => 'Home',
                            'title' => 'Living forms',
                            'href' => '/categories/home-living',
                            'ctaLabel' => 'Shop',
                            'imageUrl' => '/placeholders/product.svg',
                            'imageAlt' => 'Home campaign',
                        ],
                    ],
                ],
            ],
            [
                'key' => 's07_trending',
                'type' => 'product_rail',
                'layout_variant' => 'carousel',
                'data_source' => ['type' => 'best_sellers'],
                'content' => [
                    'headline' => "What Everyone's Loving",
                    'limit' => 8,
                    'cta' => ['label' => 'Best sellers', 'href' => '/shop?sort=best_selling'],
                ],
            ],
            [
                'key' => 's08_new_arrivals',
                'type' => 'product_rail',
                'layout_variant' => 'grid',
                'data_source' => ['type' => 'new_arrivals'],
                'content' => [
                    'headline' => 'Just Landed',
                    'limit' => 8,
                    'cta' => ['label' => 'New arrivals', 'href' => '/shop?sort=newest'],
                ],
            ],
            [
                'key' => 's09_ai_picks',
                'type' => 'ai_recommendation',
                'layout_variant' => 'rail',
                'data_source' => ['type' => 'ai_recommendations'],
                'content' => [
                    'headline' => 'Selected for You',
                    'limit' => 8,
                ],
            ],
            [
                'key' => 's10_brands',
                'type' => 'brand_grid',
                'layout_variant' => 'grid',
                'data_source' => ['type' => 'all_brands'],
                'content' => [
                    'headline' => 'Brands Worth Exploring',
                ],
            ],
            [
                'key' => 's11_ai_cta',
                'type' => 'ai_assistant_cta',
                'layout_variant' => 'banner',
                'content' => [
                    'headline' => 'Signature AI Smart Shopping',
                    'body' => 'Describe what you need — get verified catalog recommendations.',
                    'cta' => ['label' => 'Ask ShopMind AI', 'href' => '/ai'],
                ],
            ],
            [
                'key' => 's12_trust',
                'type' => 'trust_strip',
                'layout_variant' => 'four_up',
                'content' => [
                    'items' => [
                        ['title' => 'Verified catalog'],
                        ['title' => 'Secure checkout'],
                        ['title' => 'Transparent delivery'],
                        ['title' => 'Human support'],
                    ],
                ],
            ],
            [
                'key' => 's13_testimonials',
                'type' => 'testimonials',
                'layout_variant' => 'grid',
                'content' => [
                    'headline' => 'Loved by Our Customers',
                    'items' => [
                        ['quote' => 'Faster decisions without endless tabs.', 'name' => 'Nusrat', 'role' => 'Dhaka'],
                        ['quote' => 'AI helped me compare without pressure.', 'name' => 'Rahim', 'role' => 'Chittagong'],
                        ['quote' => 'Classic browse still works perfectly.', 'name' => 'Ayesha', 'role' => 'Sylhet'],
                    ],
                ],
            ],
            [
                'key' => 's14_journal',
                'type' => 'blog_grid',
                'layout_variant' => 'three_up',
                'data_source' => ['type' => 'latest_articles'],
                'content' => [
                    'headline' => 'From the Journal',
                    'limit' => 3,
                ],
            ],
            [
                'key' => 's14b_newsletter',
                'type' => 'newsletter',
                'layout_variant' => 'inline',
                'data_source' => ['type' => 'form'],
                'content' => [
                    'headline' => 'Stay in the loop',
                    'body' => 'Editorial drops and AI tips — no spam.',
                    'form_key' => 'newsletter',
                ],
            ],
            [
                'key' => 's15_final_cta',
                'type' => 'custom_cta',
                'layout_variant' => 'banner',
                'content' => [
                    'headline' => 'Ready when you are',
                    'body' => 'Browse the vault or ask the assistant — both paths work.',
                    'cta' => ['label' => 'Start shopping', 'href' => '/shop'],
                ],
            ],
        ];
    }
}
