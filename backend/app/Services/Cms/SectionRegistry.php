<?php

namespace App\Services\Cms;

use App\Exceptions\DomainException;
use Illuminate\Support\Arr;

/**
 * Code-first section type registry (Checkpoint B foundation).
 * Seeds/DB sync of cms_section_schemas is optional; validation uses this registry.
 */
class SectionRegistry
{
    /**
     * @return array<string, array<string, mixed>>
     */
    public function all(): array
    {
        return $this->definitions();
    }

    public function has(string $type): bool
    {
        $type = $this->canonicalize($type);

        return isset($this->definitions()[$type]);
    }

    /**
     * @return array<string, mixed>
     */
    public function definition(string $type): array
    {
        $type = $this->canonicalize($type);
        $def = $this->definitions()[$type] ?? null;
        if (! $def) {
            throw new DomainException("Unknown CMS section type [{$type}].", 422, 'unknown_section_type');
        }

        return $def;
    }

    public function canonicalize(string $type): string
    {
        $aliases = [
            'hero' => 'hero_slider',
            'banner' => 'promo_banner',
            'faq' => 'faq_accordion',
            'cta' => 'custom_cta',
            'editorial' => 'rich_text',
            'featured_categories' => 'category_grid',
            'featured_products' => 'product_rail',
            'promo_banner' => 'promo_banner',
        ];

        return $aliases[$type] ?? $type;
    }

    /**
     * Validate and normalize section payload. Unknown legacy types are allowed in soft mode.
     *
     * @param  array<string, mixed>  $content
     * @param  array<string, mixed>  $options
     * @return array{type: string, schema_version: int, content: array<string, mixed>, layout_variant: ?string, layout: ?array, style: ?array, data_source: ?array, visibility: array<string, bool>, is_enabled: bool}
     */
    public function validatePayload(string $type, array $content, array $options = [], bool $strict = false): array
    {
        $canonical = $this->canonicalize($type);
        $known = isset($this->definitions()[$canonical]);

        if ($strict && ! $known) {
            throw new DomainException("Unknown CMS section type [{$type}].", 422, 'unknown_section_type');
        }

        $def = $known ? $this->definitions()[$canonical] : null;
        $schemaVersion = (int) ($options['schema_version'] ?? $def['version'] ?? 1);
        $layoutVariant = $options['layout_variant'] ?? ($def['default_layout_variant'] ?? null);

        if ($def && $layoutVariant !== null) {
            $allowed = $def['layout_variants'] ?? [];
            if ($allowed !== [] && ! in_array($layoutVariant, $allowed, true)) {
                throw new DomainException(
                    "Layout variant [{$layoutVariant}] is not allowed for [{$canonical}].",
                    422,
                    'invalid_layout_variant'
                );
            }
        }

        // Strip commerce-authority keys always.
        unset($content['inventory'], $content['payment'], $content['stock'], $content['price_override']);

        if ($def) {
            foreach ($def['required_content_fields'] ?? [] as $field) {
                if (! Arr::has($content, $field) && ! Arr::has($def['default_config'] ?? [], $field)) {
                    // Soft-fill from defaults when missing.
                    if (Arr::has($def['default_config'] ?? [], $field)) {
                        Arr::set($content, $field, Arr::get($def['default_config'], $field));
                    }
                }
            }
            $content = array_replace_recursive($def['default_config'] ?? [], $content);
        }

        $content = CmsContentSanitizer::sanitizeSectionContent($content);

        $style = null;
        if (isset($options['style']) && is_array($options['style'])) {
            $allowedBg = ['default', 'surface', 'muted', 'dark', 'accent', 'warm'];
            $allowedSpacing = ['compact', 'normal', 'relaxed'];
            $allowedAlign = ['left', 'center', 'right'];
            $candidate = [];
            if (isset($options['style']['background']) && in_array($options['style']['background'], $allowedBg, true)) {
                $candidate['background'] = $options['style']['background'];
            }
            if (isset($options['style']['spacing']) && in_array($options['style']['spacing'], $allowedSpacing, true)) {
                $candidate['spacing'] = $options['style']['spacing'];
            }
            if (isset($options['style']['alignment']) && in_array($options['style']['alignment'], $allowedAlign, true)) {
                $candidate['alignment'] = $options['style']['alignment'];
            }
            $style = $candidate !== [] ? $candidate : null;
        }

        $visibility = $options['visibility'] ?? ['desktop' => true, 'mobile' => true];
        if (! is_array($visibility)) {
            throw new DomainException('visibility must be an object.', 422, 'invalid_visibility');
        }
        $visibility = [
            'desktop' => (bool) ($visibility['desktop'] ?? true),
            'mobile' => (bool) ($visibility['mobile'] ?? true),
        ];

        $dataSource = $options['data_source'] ?? null;
        if (is_array($dataSource)) {
            unset($dataSource['inventory'], $dataSource['payment'], $dataSource['stock'], $dataSource['price_override']);
            $allowedSources = $def['data_sources'] ?? null;
            if (is_array($allowedSources) && $allowedSources !== [] && isset($dataSource['type'])) {
                if (! in_array($dataSource['type'], $allowedSources, true)) {
                    throw new DomainException(
                        "Data source [{$dataSource['type']}] is not allowed for [{$canonical}].",
                        422,
                        'invalid_data_source'
                    );
                }
            }
        }

        return [
            'type' => $known ? $canonical : $type,
            'schema_version' => $schemaVersion,
            'content' => $content,
            'layout_variant' => is_string($layoutVariant) ? $layoutVariant : null,
            'layout' => isset($options['layout']) && is_array($options['layout']) ? $options['layout'] : null,
            'style' => $style,
            'data_source' => is_array($dataSource) ? $dataSource : null,
            'visibility' => $visibility,
            'is_enabled' => array_key_exists('is_enabled', $options) ? (bool) $options['is_enabled'] : true,
        ];
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function seedRecords(): array
    {
        $rows = [];
        foreach ($this->definitions() as $type => $def) {
            $rows[] = [
                'type' => $type,
                'version' => $def['version'],
                'display_name' => $def['display_name'],
                'category' => $def['category'],
                'description' => $def['description'],
                'config_schema' => $def['config_schema'],
                'default_config' => $def['default_config'],
                'layout_variants' => $def['layout_variants'],
                'allowed_page_types' => $def['allowed_page_types'],
                'is_active' => true,
            ];
        }

        return $rows;
    }

    /**
     * @return array<string, array<string, mixed>>
     */
    private function definitions(): array
    {
        $allPages = ['home', 'about', 'help', 'journal', 'brand', 'category', 'deals', 'contact', 'policy', 'default'];

        return [
            'hero_slider' => [
                'version' => 1,
                'display_name' => 'Hero Slider',
                'category' => 'hero',
                'description' => 'Multi-slide homepage hero. Add slides with imageUrl + headline; storefront rotates them.',
                'default_layout_variant' => 'full_bleed',
                'layout_variants' => ['full_bleed', 'split', 'minimal'],
                'allowed_page_types' => $allPages,
                'data_sources' => [],
                'required_content_fields' => ['headline'],
                'default_config' => [
                    'eyebrow' => null,
                    'headline' => '',
                    'subheadline' => null,
                    'slides' => [
                        [
                            'headline' => 'Slide 1 headline',
                            'body' => 'Supporting copy for slide 1.',
                            'imageUrl' => '',
                            'imageAlt' => 'Hero slide 1',
                            'cta' => ['label' => 'Shop', 'href' => '/shop'],
                        ],
                    ],
                    'autoplay' => true,
                    'interval_ms' => 6000,
                ],
                'config_schema' => [
                    'type' => 'object',
                    'properties' => [
                        'eyebrow' => ['type' => ['string', 'null']],
                        'headline' => ['type' => 'string'],
                        'subheadline' => ['type' => ['string', 'null']],
                        'slides' => [
                            'type' => 'array',
                            'items' => [
                                'type' => 'object',
                                'properties' => [
                                    'headline' => ['type' => 'string'],
                                    'body' => ['type' => ['string', 'null']],
                                    'imageUrl' => ['type' => 'string'],
                                    'imageAlt' => ['type' => ['string', 'null']],
                                    'cta' => ['type' => ['object', 'null']],
                                ],
                            ],
                        ],
                        'autoplay' => ['type' => 'boolean'],
                        'interval_ms' => ['type' => 'integer'],
                    ],
                ],
            ],
            'editorial_hero' => [
                'version' => 1,
                'display_name' => 'Editorial Hero',
                'category' => 'hero',
                'description' => 'Single-composition editorial hero.',
                'default_layout_variant' => 'asymmetric',
                'layout_variants' => ['asymmetric', 'centered', 'split'],
                'allowed_page_types' => ['about', 'brand', 'journal', 'deals', 'help', 'default'],
                'data_sources' => [],
                'required_content_fields' => ['headline'],
                'default_config' => [
                    'eyebrow' => null,
                    'headline' => '',
                    'body' => null,
                    'primary_cta' => null,
                    'secondary_cta' => null,
                    'media' => null,
                ],
                'config_schema' => ['type' => 'object'],
            ],
            'rich_text' => [
                'version' => 1,
                'display_name' => 'Rich Text',
                'category' => 'editorial',
                'description' => 'Safe structured rich text block.',
                'default_layout_variant' => 'prose',
                'layout_variants' => ['prose', 'narrow', 'wide'],
                'allowed_page_types' => $allPages,
                'data_sources' => [],
                'required_content_fields' => [],
                'default_config' => ['headline' => null, 'body' => '', 'blocks' => []],
                'config_schema' => ['type' => 'object'],
            ],
            'image_text_split' => [
                'version' => 1,
                'display_name' => 'Image + Text Split',
                'category' => 'editorial',
                'description' => 'Media and copy side-by-side.',
                'default_layout_variant' => 'image_left',
                'layout_variants' => ['image_left', 'image_right'],
                'allowed_page_types' => ['about', 'brand', 'help', 'default'],
                'data_sources' => [],
                'required_content_fields' => ['headline'],
                'default_config' => ['headline' => '', 'body' => null, 'media' => null, 'cta' => null],
                'config_schema' => ['type' => 'object'],
            ],
            'feature_grid' => [
                'version' => 1,
                'display_name' => 'Feature Grid',
                'category' => 'editorial',
                'description' => 'Icon/feature cards.',
                'default_layout_variant' => 'three_up',
                'layout_variants' => ['two_up', 'three_up', 'four_up'],
                'allowed_page_types' => $allPages,
                'data_sources' => [],
                'required_content_fields' => [],
                'default_config' => ['headline' => null, 'items' => []],
                'config_schema' => ['type' => 'object'],
            ],
            'trust_strip' => [
                'version' => 1,
                'display_name' => 'Trust Strip',
                'category' => 'editorial',
                'description' => 'Compact trust / reassurance pillars.',
                'default_layout_variant' => 'four_up',
                'layout_variants' => ['three_up', 'four_up'],
                'allowed_page_types' => $allPages,
                'data_sources' => [],
                'required_content_fields' => [],
                'default_config' => ['items' => []],
                'config_schema' => ['type' => 'object'],
            ],
            'faq_accordion' => [
                'version' => 1,
                'display_name' => 'FAQ Accordion',
                'category' => 'support',
                'description' => 'FAQ groups and answers.',
                'default_layout_variant' => 'two_column',
                'layout_variants' => ['single', 'two_column'],
                'allowed_page_types' => ['help', 'about', 'contact', 'policy', 'default'],
                'data_sources' => [],
                'required_content_fields' => [],
                'default_config' => ['headline' => null, 'items' => []],
                'config_schema' => ['type' => 'object'],
            ],
            'category_grid' => [
                'version' => 1,
                'display_name' => 'Category Grid',
                'category' => 'commerce',
                'description' => 'Curated category cards.',
                'default_layout_variant' => 'bento',
                'layout_variants' => ['bento', 'grid'],
                'allowed_page_types' => ['home', 'shop', 'default'],
                'data_sources' => ['manual_categories', 'homepage_categories'],
                'required_content_fields' => [],
                'default_config' => ['headline' => null, 'subtitle' => null],
                'config_schema' => ['type' => 'object'],
            ],
            'product_rail' => [
                'version' => 1,
                'display_name' => 'Product Rail',
                'category' => 'commerce',
                'description' => 'Product carousel/rail from catalog query.',
                'default_layout_variant' => 'carousel',
                'layout_variants' => ['carousel', 'grid'],
                'allowed_page_types' => ['home', 'brand', 'category', 'deals', 'default'],
                'data_sources' => ['manual_products', 'category', 'brand', 'new_arrivals', 'best_sellers', 'featured', 'deals', 'ai_recommendations'],
                'required_content_fields' => [],
                'default_config' => ['headline' => null, 'subtitle' => null, 'limit' => 8],
                'config_schema' => ['type' => 'object'],
            ],
            'product_grid' => [
                'version' => 1,
                'display_name' => 'Product Grid',
                'category' => 'commerce',
                'description' => 'Product listing presentation shell (query remains catalog DOMAIN).',
                'default_layout_variant' => 'four_col',
                'layout_variants' => ['three_col', 'four_col'],
                'allowed_page_types' => ['shop', 'category', 'brand', 'default'],
                'data_sources' => ['category', 'brand', 'search', 'manual_products'],
                'required_content_fields' => [],
                'default_config' => ['headline' => null, 'limit' => 24],
                'config_schema' => ['type' => 'object'],
            ],
            'brand_grid' => [
                'version' => 1,
                'display_name' => 'Brand Grid',
                'category' => 'commerce',
                'description' => 'Brand tiles / directory highlights.',
                'default_layout_variant' => 'grid',
                'layout_variants' => ['grid', 'marquee'],
                'allowed_page_types' => ['home', 'brands', 'default'],
                'data_sources' => ['manual_brands', 'all_brands'],
                'required_content_fields' => [],
                'default_config' => ['headline' => null],
                'config_schema' => ['type' => 'object'],
            ],
            'brand_spotlight' => [
                'version' => 1,
                'display_name' => 'Brand Spotlight',
                'category' => 'commerce',
                'description' => 'Featured atelier spotlight cards.',
                'default_layout_variant' => 'magazine',
                'layout_variants' => ['magazine', 'stack'],
                'allowed_page_types' => ['brands', 'brand', 'home', 'default'],
                'data_sources' => ['manual_brands'],
                'required_content_fields' => [],
                'default_config' => ['headline' => null, 'items' => []],
                'config_schema' => ['type' => 'object'],
            ],
            'promo_banner' => [
                'version' => 1,
                'display_name' => 'Promotional Banner',
                'category' => 'growth',
                'description' => 'Promotional banner; campaign binding optional.',
                'default_layout_variant' => 'wide',
                'layout_variants' => ['wide', 'compact', 'trio'],
                'allowed_page_types' => $allPages,
                'data_sources' => ['none', 'campaign'],
                'required_content_fields' => [],
                'default_config' => ['headline' => null, 'cta' => null, 'media' => null],
                'config_schema' => ['type' => 'object'],
            ],
            'flash_deals' => [
                'version' => 2,
                'display_name' => 'Flash Deals',
                'category' => 'growth',
                'description' => 'Vault product carousel; countdown/prices from promotions + catalog only.',
                'default_layout_variant' => 'rail',
                'layout_variants' => ['rail', 'carousel'],
                'allowed_page_types' => ['home', 'deals', 'default'],
                'data_sources' => ['active_deals', 'campaign'],
                'required_content_fields' => [],
                'default_config' => [
                    'eyebrow' => 'Private Flash Release',
                    'headline' => 'Limited-Time Vault Finds',
                    'cta' => ['label' => 'View All Vault Drops', 'href' => '/deals'],
                    'limit' => 12,
                    'autoplay' => false,
                    'show_arrows' => true,
                    'show_countdown' => true,
                    'show_discount_badge' => true,
                    'show_wishlist' => true,
                    'show_rating' => true,
                    'show_add_to_bag' => true,
                ],
                'config_schema' => [
                    'type' => 'object',
                    'properties' => [
                        'eyebrow' => ['type' => 'string'],
                        'headline' => ['type' => 'string'],
                        'cta' => ['type' => 'object'],
                        'limit' => ['type' => 'integer', 'minimum' => 1, 'maximum' => 24],
                        'autoplay' => ['type' => 'boolean'],
                        'show_arrows' => ['type' => 'boolean'],
                        'show_countdown' => ['type' => 'boolean'],
                        'show_discount_badge' => ['type' => 'boolean'],
                        'show_wishlist' => ['type' => 'boolean'],
                        'show_rating' => ['type' => 'boolean'],
                        'show_add_to_bag' => ['type' => 'boolean'],
                    ],
                ],
            ],
            'ai_assistant_cta' => [
                'version' => 1,
                'display_name' => 'AI Assistant CTA',
                'category' => 'ai',
                'description' => 'Entry point into Lumière AI.',
                'default_layout_variant' => 'card',
                'layout_variants' => ['card', 'banner', 'inline'],
                'allowed_page_types' => $allPages,
                'data_sources' => [],
                'required_content_fields' => [],
                'default_config' => ['headline' => null, 'body' => null, 'cta' => ['label' => 'Ask Lumière AI', 'href' => '/ai']],
                'config_schema' => ['type' => 'object'],
            ],
            'ai_recommendation' => [
                'version' => 1,
                'display_name' => 'AI Recommendation Showcase',
                'category' => 'ai',
                'description' => 'AI product IDs resolved via catalog DOMAIN.',
                'default_layout_variant' => 'rail',
                'layout_variants' => ['rail', 'grid'],
                'allowed_page_types' => ['home', 'default'],
                'data_sources' => ['ai_recommendations'],
                'required_content_fields' => [],
                'default_config' => ['headline' => null, 'limit' => 8],
                'config_schema' => ['type' => 'object'],
            ],
            'ai_search_banner' => [
                'version' => 1,
                'display_name' => 'AI Search Banner',
                'category' => 'ai',
                'description' => 'Search-first hero for help/search surfaces.',
                'default_layout_variant' => 'centered',
                'layout_variants' => ['centered'],
                'allowed_page_types' => ['help', 'search', 'home', 'default'],
                'data_sources' => [],
                'required_content_fields' => [],
                'default_config' => ['headline' => null, 'placeholder' => null, 'chips' => []],
                'config_schema' => ['type' => 'object'],
            ],
            'blog_grid' => [
                'version' => 1,
                'display_name' => 'Blog Grid',
                'category' => 'content',
                'description' => 'Article cards from CMS articles.',
                'default_layout_variant' => 'three_up',
                'layout_variants' => ['two_up', 'three_up'],
                'allowed_page_types' => ['home', 'journal', 'default'],
                'data_sources' => ['latest_articles', 'manual_articles'],
                'required_content_fields' => [],
                'default_config' => ['headline' => null, 'limit' => 3],
                'config_schema' => ['type' => 'object'],
            ],
            'buying_guide_cards' => [
                'version' => 1,
                'display_name' => 'Buying Guide Cards',
                'category' => 'content',
                'description' => 'Buying guide article cards.',
                'default_layout_variant' => 'three_up',
                'layout_variants' => ['three_up'],
                'allowed_page_types' => ['brand', 'journal', 'default'],
                'data_sources' => ['buying_guides', 'manual_articles'],
                'required_content_fields' => [],
                'default_config' => ['headline' => null, 'items' => []],
                'config_schema' => ['type' => 'object'],
            ],
            'newsletter' => [
                'version' => 1,
                'display_name' => 'Newsletter',
                'category' => 'growth',
                'description' => 'Newsletter signup presentation.',
                'default_layout_variant' => 'inline',
                'layout_variants' => ['inline', 'card'],
                'allowed_page_types' => ['home', 'journal', 'default'],
                'data_sources' => ['form'],
                'required_content_fields' => [],
                'default_config' => ['headline' => null, 'body' => null, 'form_key' => 'newsletter'],
                'config_schema' => ['type' => 'object'],
            ],
            'contact_form' => [
                'version' => 1,
                'display_name' => 'Contact Form',
                'category' => 'support',
                'description' => 'Contact form presentation bound to form definition.',
                'default_layout_variant' => 'split',
                'layout_variants' => ['split', 'stacked'],
                'allowed_page_types' => ['contact', 'help', 'default'],
                'data_sources' => ['form'],
                'required_content_fields' => [],
                'default_config' => ['headline' => null, 'form_key' => 'contact'],
                'config_schema' => ['type' => 'object'],
            ],
            'corporate_rfq_form' => [
                'version' => 1,
                'display_name' => 'Corporate RFQ Form',
                'category' => 'b2b',
                'description' => 'B2B RFQ presentation; submission DOMAIN handled separately.',
                'default_layout_variant' => 'stacked',
                'layout_variants' => ['stacked'],
                'allowed_page_types' => ['corporate', 'contact', 'default'],
                'data_sources' => ['form'],
                'required_content_fields' => [],
                'default_config' => ['headline' => null, 'form_key' => 'corporate_rfq'],
                'config_schema' => ['type' => 'object'],
            ],
            'custom_cta' => [
                'version' => 1,
                'display_name' => 'Custom CTA',
                'category' => 'growth',
                'description' => 'Reusable call-to-action block.',
                'default_layout_variant' => 'banner',
                'layout_variants' => ['banner', 'inline', 'card'],
                'allowed_page_types' => $allPages,
                'data_sources' => [],
                'required_content_fields' => [],
                'default_config' => ['headline' => null, 'body' => null, 'cta' => null],
                'config_schema' => ['type' => 'object'],
            ],
            'help_order_rail' => [
                'version' => 1,
                'display_name' => 'Help Order Rail',
                'category' => 'support',
                'description' => 'Presentation shell for recent orders (data from Orders DOMAIN).',
                'default_layout_variant' => 'dual',
                'layout_variants' => ['dual', 'list'],
                'allowed_page_types' => ['help', 'default'],
                'data_sources' => ['customer_recent_orders'],
                'required_content_fields' => [],
                'default_config' => ['headline' => null, 'subtitle' => null],
                'config_schema' => ['type' => 'object'],
            ],
            'related_products' => [
                'version' => 1,
                'display_name' => 'Related Products',
                'category' => 'commerce',
                'description' => 'Related products rail.',
                'default_layout_variant' => 'rail',
                'layout_variants' => ['rail', 'grid'],
                'allowed_page_types' => ['product', 'journal', 'default'],
                'data_sources' => ['related_products', 'manual_products'],
                'required_content_fields' => [],
                'default_config' => ['headline' => null, 'limit' => 8],
                'config_schema' => ['type' => 'object'],
            ],
            'comparison_matrix' => [
                'version' => 1,
                'display_name' => 'Comparison Matrix',
                'category' => 'commerce',
                'description' => 'Editorial comparison table; product facts from DOMAIN when bound.',
                'default_layout_variant' => 'table',
                'layout_variants' => ['table'],
                'allowed_page_types' => ['brand', 'compare', 'default'],
                'data_sources' => ['manual', 'product_ids'],
                'required_content_fields' => [],
                'default_config' => ['headline' => null, 'columns' => [], 'rows' => []],
                'config_schema' => ['type' => 'object'],
            ],
            'testimonials' => [
                'version' => 1,
                'display_name' => 'Testimonials',
                'category' => 'editorial',
                'description' => 'Customer testimonials.',
                'default_layout_variant' => 'carousel',
                'layout_variants' => ['carousel', 'grid'],
                'allowed_page_types' => ['home', 'about', 'default'],
                'data_sources' => [],
                'required_content_fields' => [],
                'default_config' => ['headline' => null, 'items' => []],
                'config_schema' => ['type' => 'object'],
            ],
            'video_feature' => [
                'version' => 1,
                'display_name' => 'Video Feature',
                'category' => 'media',
                'description' => 'Featured video block.',
                'default_layout_variant' => 'contained',
                'layout_variants' => ['contained', 'full'],
                'allowed_page_types' => ['about', 'brand', 'home', 'default'],
                'data_sources' => [],
                'required_content_fields' => [],
                'default_config' => ['headline' => null, 'video' => null],
                'config_schema' => ['type' => 'object'],
            ],
            'countdown_campaign' => [
                'version' => 1,
                'display_name' => 'Countdown Campaign',
                'category' => 'growth',
                'description' => 'Countdown presentation; end time from promotions DOMAIN.',
                'default_layout_variant' => 'banner',
                'layout_variants' => ['banner'],
                'allowed_page_types' => ['home', 'deals', 'default'],
                'data_sources' => ['campaign'],
                'required_content_fields' => [],
                'default_config' => ['headline' => null],
                'config_schema' => ['type' => 'object'],
            ],
            'global_footer_cta' => [
                'version' => 1,
                'display_name' => 'Global Footer CTA',
                'category' => 'global',
                'description' => 'Reusable footer CTA block.',
                'default_layout_variant' => 'bar',
                'layout_variants' => ['bar', 'card'],
                'allowed_page_types' => $allPages,
                'data_sources' => [],
                'required_content_fields' => [],
                'default_config' => ['headline' => null, 'cta' => null],
                'config_schema' => ['type' => 'object'],
            ],
            'announcement_bar' => [
                'version' => 1,
                'display_name' => 'Announcement Bar',
                'category' => 'global',
                'description' => 'Top announcement / utility messaging.',
                'default_layout_variant' => 'utility',
                'layout_variants' => ['utility'],
                'allowed_page_types' => $allPages,
                'data_sources' => [],
                'required_content_fields' => [],
                'default_config' => ['message' => null, 'links' => []],
                'config_schema' => ['type' => 'object'],
            ],
        ];
    }
}
