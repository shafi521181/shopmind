<?php

namespace App\Services\Ai;

use App\Services\Ai\Search\CatalogSearchManager;
use App\Services\Ai\Support\CatalogGrounding;
use App\Services\Ai\Support\PromptInjectionGuard;
use App\Services\Catalog\ProductQueryService;

class SemanticSearchService
{
    public function __construct(
        private readonly IntentExtractionService $intents,
        private readonly CatalogSearchManager $search,
        private readonly CatalogGrounding $grounding,
        private readonly PromptInjectionGuard $guard,
        private readonly ProductQueryService $catalog,
        private readonly AiUsageMonitor $usage,
    ) {}

    /**
     * NL search → filters → indexed retrieval → MySQL grounding → classic fallback.
     *
     * @return array<string, mixed>
     */
    public function search(string $query, string $locale = 'en', ?\App\Models\AiSession $session = null, ?\App\Models\User $user = null, ?array $extractedOverride = null): array
    {
        $started = microtime(true);
        $inspected = $this->guard->inspect($query);
        $extracted = $extractedOverride ?? $this->intents->extract($inspected['sanitized'], $locale, $session);
        $filters = array_merge($extracted['filters'], [
            'limit' => (int) config('shopmind.ai.limits.max_products_per_response', 8),
        ]);

        $retrieval = $this->search->search($filters);
        $ids = array_column($retrieval['hits'], 'product_id');
        $products = $this->grounding->publishedByIds($ids);

        // If index returned stale/unpublished IDs, drop them; fall back to SQL catalog listing.
        $usedFallback = $retrieval['used_fallback'];
        if ($products->isEmpty()) {
            $page = $this->catalog->listPublished(array_merge($filters, ['per_page' => $filters['limit']]));
            $products = collect($page->items());
            $usedFallback = true;
            $retrieval['driver'] = 'mysql_sql_fallback';
            $retrieval['retrieval_mode'] = 'lexical_fallback';
        }

        $scoreById = collect($retrieval['hits'])->keyBy('product_id');
        $semanticAvailable = (bool) ($retrieval['semantic_available'] ?? false);
        $retrievalMode = (string) ($retrieval['retrieval_mode'] ?? 'lexical_enhanced');

        $this->usage->log(
            'ai.search',
            $session?->provider ?? config('shopmind.ai.default_provider'),
            (bool) ($session?->is_sandbox ?? true),
            'ok',
            $session,
            $user,
            (int) ((microtime(true) - $started) * 1000),
            null,
            null,
            $usedFallback,
            $inspected['flagged'],
            [
                'intent' => $extracted['intent'],
                'driver' => $retrieval['driver'],
                'retrieval_mode' => $retrievalMode,
                'semantic_available' => $semanticAvailable,
            ],
        );

        return [
            'query' => $inspected['sanitized'],
            'locale' => $extracted['locale'],
            'intent' => $extracted['intent'],
            'mapped_filters' => $extracted['filters'],
            'preferences' => $extracted['preferences'],
            'budget_minor' => $extracted['budget_minor'],
            'retrieval_driver' => $retrieval['driver'],
            'retrieval_mode' => $retrievalMode,
            'ranking_version' => config('shopmind.ai.search.ranking_version', 'ai-sem-1.0'),
            'semantic_available' => $semanticAvailable,
            'result_count' => $products->count(),
            'used_catalog_fallback' => $usedFallback,
            'injection_flagged' => $inspected['flagged'],
            'products' => $products->map(function ($product) use ($scoreById, $extracted) {
                $card = $this->grounding->toPublicCard($product, [
                    'color' => $extracted['preferences']['color'] ?? null,
                    'size' => $extracted['preferences']['size'] ?? null,
                ]);
                $hit = $scoreById->get($product->id);
                $card['relevance_score'] = $hit['score'] ?? null;
                $card['lexical_score'] = $hit['lexical_score'] ?? null;
                $card['semantic_score'] = $hit['semantic_score'] ?? null;
                $card['relevance_note'] = 'Hybrid/lexical ranking score only — not a calibrated confidence probability.';

                return $card;
            })->values()->all(),
            'catalog_ms' => (int) ((microtime(true) - $started) * 1000),
            'response_kind' => 'deterministic_catalog',
            'mode_label' => config('shopmind.ai.mode_label'),
            'is_sandbox' => (bool) ($session?->is_sandbox ?? config('shopmind.ai.default_provider') === 'sandbox'),
        ];
    }
}
