<?php

namespace Database\Seeders;

use App\Enums\CmsWorkflowStatus;
use App\Models\CmsPage;
use App\Models\User;
use App\Services\Cms\CmsPageService;
use Illuminate\Database\Seeder;

/**
 * Checkpoint C — draft CMS pages for About, Journal, Help Center (EN).
 * Never publishes. Safe to re-run (updates existing drafts by slug+locale).
 */
class CmsEditorialPagesSeeder extends Seeder
{
    public function run(): void
    {
        $service = app(CmsPageService::class);
        $actor = User::query()->where('staff_role', 'admin')->first()
            ?? User::query()->whereNotNull('staff_role')->first();

        foreach ($this->definitions() as $def) {
            $page = CmsPage::query()
                ->where('slug', $def['slug'])
                ->where('locale', $def['locale'])
                ->first();

            if (! $page) {
                $page = $service->create([
                    'title' => $def['title'],
                    'slug' => $def['slug'],
                    'locale' => $def['locale'],
                    'template' => $def['template'],
                    'seo_title' => $def['seo_title'],
                    'seo_description' => $def['seo_description'],
                    'noindex' => true,
                    'meta' => ['seed' => 'checkpoint_c', 'design_source' => $def['design_source']],
                ], $actor);
            } else {
                // Keep existing published pages untouched; only refresh draft shells.
                if ($page->status === 'published' && $page->workflow_status === CmsWorkflowStatus::Published->value) {
                    $this->command?->warn("Skipping published page {$def['slug']} ({$def['locale']})");

                    continue;
                }
                $page = $service->update($page, [
                    'title' => $def['title'],
                    'template' => $def['template'],
                    'seo_title' => $def['seo_title'],
                    'seo_description' => $def['seo_description'],
                    'lock_version' => $page->lock_version,
                ], $actor);
            }

            foreach ($def['sections'] as $index => $section) {
                $service->upsertSection(
                    $page,
                    $section['key'],
                    $section['type'],
                    $section['content'],
                    $index,
                    false,
                    [
                        'layout_variant' => $section['layout_variant'] ?? null,
                        'is_enabled' => true,
                        'visibility' => ['desktop' => true, 'mobile' => true],
                    ],
                    $actor
                );
            }

            $this->command?->info("Seeded draft CMS page: {$def['slug']} ({$def['locale']})");
        }
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function definitions(): array
    {
        return [
            [
                'title' => 'About ShopMind',
                'slug' => 'about',
                'locale' => 'en',
                'template' => 'about',
                'seo_title' => 'About ShopMind AI',
                'seo_description' => 'Our story, values, and how we help shoppers in Bangladesh.',
                'design_source' => 'About.html',
                'sections' => [
                    [
                        'key' => 'hero',
                        'type' => 'editorial_hero',
                        'layout_variant' => 'asymmetric',
                        'content' => [
                            'eyebrow' => 'About',
                            'headline' => 'Shopping, clarified by design and AI',
                            'subheadline' => 'ShopMind AI helps Bangladesh shoppers discover the right products with confidence.',
                            'cta' => ['label' => 'Explore the shop', 'href' => '/shop'],
                        ],
                    ],
                    [
                        'key' => 'story',
                        'type' => 'image_text_split',
                        'layout_variant' => 'image_right',
                        'content' => [
                            'headline' => 'Built for clarity',
                            'body' => 'We combine curated catalog merchandising with an AI assistant so classic browse and guided shopping both work.',
                            'media' => null,
                            'cta' => null,
                        ],
                    ],
                    [
                        'key' => 'pillars',
                        'type' => 'feature_grid',
                        'layout_variant' => 'three_up',
                        'content' => [
                            'headline' => 'What we stand for',
                            'items' => [
                                ['title' => 'Honest catalog', 'body' => 'Prices and stock come from commerce systems — never invented in CMS.'],
                                ['title' => 'AI that assists', 'body' => 'Lumière AI helps decide; it never replaces browse, cart, or checkout.'],
                                ['title' => 'Local trust', 'body' => 'Delivery, warranty, and support messaging stay grounded in real policies.'],
                            ],
                        ],
                    ],
                    [
                        'key' => 'trust',
                        'type' => 'trust_strip',
                        'layout_variant' => 'three_up',
                        'content' => [
                            'items' => [
                                ['title' => 'Secure checkout'],
                                ['title' => 'Verified sellers — single vendor'],
                                ['title' => 'Support that answers'],
                            ],
                        ],
                    ],
                ],
            ],
            [
                'title' => 'Journal',
                'slug' => 'journal',
                'locale' => 'en',
                'template' => 'journal',
                'seo_title' => 'ShopMind Journal',
                'seo_description' => 'Buying guides, stories, and product insights from ShopMind.',
                'design_source' => 'Blog.html / Journal',
                'sections' => [
                    [
                        'key' => 'hero',
                        'type' => 'editorial_hero',
                        'layout_variant' => 'centered',
                        'content' => [
                            'eyebrow' => 'Journal',
                            'headline' => 'Guides worth reading',
                            'subheadline' => 'Editorial stories and buying guides — products linked by ID, never by invented prices.',
                        ],
                    ],
                    [
                        'key' => 'grid',
                        'type' => 'blog_grid',
                        'layout_variant' => 'three_up',
                        'content' => [
                            'headline' => 'Latest from the journal',
                            'limit' => 6,
                        ],
                    ],
                    [
                        'key' => 'guides',
                        'type' => 'buying_guide_cards',
                        'layout_variant' => 'three_up',
                        'content' => [
                            'headline' => 'Buying guides',
                            'items' => [],
                        ],
                    ],
                    [
                        'key' => 'newsletter',
                        'type' => 'newsletter',
                        'layout_variant' => 'inline',
                        'content' => [
                            'headline' => 'Stay in the loop',
                            'body' => 'New guides and launches — no spam.',
                            'form_key' => 'newsletter',
                        ],
                    ],
                ],
            ],
            [
                'title' => 'Help Center',
                'slug' => 'help',
                'locale' => 'en',
                'template' => 'help',
                'seo_title' => 'Help Center — ShopMind AI',
                'seo_description' => 'Find answers, track orders, and contact ShopMind support.',
                'design_source' => 'Help Center.html',
                'sections' => [
                    [
                        'key' => 'search',
                        'type' => 'ai_search_banner',
                        'layout_variant' => 'centered',
                        'content' => [
                            'headline' => 'How can we help?',
                            'placeholder' => 'Search help articles or ask Lumière AI',
                            'chips' => ['Orders', 'Returns', 'Warranty', 'Payments'],
                        ],
                    ],
                    [
                        'key' => 'orders',
                        'type' => 'help_order_rail',
                        'layout_variant' => 'dual',
                        'content' => [
                            'headline' => 'Your recent orders',
                            'subtitle' => 'Sign in to see order status — data comes from Orders, not CMS.',
                        ],
                    ],
                    [
                        'key' => 'faq',
                        'type' => 'faq_accordion',
                        'layout_variant' => 'two_column',
                        'content' => [
                            'headline' => 'Popular questions',
                            'items' => [
                                ['q' => 'How do I track my order?', 'a' => 'Sign in and open Orders, or use the tracking link in your confirmation SMS/email.'],
                                ['q' => 'What is your return window?', 'a' => 'See the Returns policy page for the current window and eligible categories.'],
                                ['q' => 'Can the AI change prices?', 'a' => 'No. Catalog pricing and stock are authoritative; AI only helps you choose.'],
                            ],
                        ],
                    ],
                    [
                        'key' => 'contact',
                        'type' => 'contact_form',
                        'layout_variant' => 'split',
                        'content' => [
                            'headline' => 'Still need help?',
                            'form_key' => 'contact',
                        ],
                    ],
                ],
            ],
        ];
    }
}
