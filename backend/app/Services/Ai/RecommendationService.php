<?php

namespace App\Services\Ai;

use App\Models\AiRecommendation;
use App\Models\AiSession;
use App\Models\Product;
use App\Services\Ai\Support\CatalogGrounding;
use Illuminate\Support\Facades\DB;

class RecommendationService
{
    public function __construct(
        private readonly SemanticSearchService $search,
        private readonly CatalogGrounding $grounding,
    ) {}

    /**
     * @param  array{budget_minor?: int|null, category?: string|null, brand?: string|null, q?: string|null}  $constraints
     * @return array<string, mixed>
     */
    public function recommend(AiSession $session, string $query, array $constraints = []): array
    {
        $locale = $session->locale ?? 'en';
        $result = $this->search->search(
            $query,
            $locale,
            $session,
            $session->user,
        );

        $filters = array_filter([
            'q' => $constraints['q'] ?? $result['mapped_filters']['q'] ?? $query,
            'category' => $constraints['category'] ?? $result['mapped_filters']['category'] ?? null,
            'brand' => $constraints['brand'] ?? $result['mapped_filters']['brand'] ?? null,
            'max_price' => $constraints['budget_minor'] ?? $result['budget_minor'] ?? null,
        ], fn ($v) => $v !== null && $v !== '');

        // Re-run with explicit constraints for budget/preferences.
        if ($filters !== $result['mapped_filters']) {
            $result = $this->search->search(
                implode(' ', array_filter([$filters['q'] ?? '', $filters['category'] ?? '', $filters['brand'] ?? ''])),
                $locale,
                $session,
                $session->user,
            );
            // Apply budget filter in grounding set
            if (! empty($filters['max_price'])) {
                $result['products'] = array_values(array_filter(
                    $result['products'],
                    fn (array $p) => (int) $p['price_amount_minor'] <= (int) $filters['max_price'],
                ));
            }
        }

        return DB::transaction(function () use ($session, $result, $filters) {
            $recs = [];
            $rank = 1;
            foreach (array_slice($result['products'], 0, 5) as $card) {
                $product = Product::query()
                    ->published()
                    ->where(function ($q): void {
                        $q->where('ai_recommendation_eligible', true)
                            ->orWhereNull('ai_recommendation_eligible');
                    })
                    ->find($card['id']);
                if (! $product || ! $product->isPubliclyVisible()) {
                    continue;
                }

                $rationale = $this->rationale($product, $filters);
                $rec = AiRecommendation::query()->create([
                    'ai_session_id' => $session->id,
                    'product_id' => $product->id,
                    'product_variant_id' => $product->defaultVariant()?->id,
                    'rationale' => $rationale,
                    'status' => 'suggested',
                    'rank' => $rank,
                    'explanation_type' => 'rule',
                    'relevance_score' => $card['relevance_score'] ?? null,
                    'constraints_matched' => $filters,
                    'verified_against_catalog' => true,
                ]);

                $recs[] = [
                    'recommendation_id' => $rec->id,
                    'rank' => $rank,
                    'product' => $card,
                    'rationale' => $rationale,
                    'explanation_type' => 'rule',
                    'relevance_score' => $card['relevance_score'] ?? null,
                    'relevance_note' => 'Not a calibrated confidence probability.',
                    'verified_against_catalog' => true,
                ];
                $rank++;
            }

            return [
                'recommendations' => $recs,
                'constraints' => $filters,
                'is_sandbox' => $session->is_sandbox,
                'mode_label' => config('shopmind.ai.mode_label'),
                'confidence_calibrated' => false,
            ];
        });
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    private function rationale(Product $product, array $filters): string
    {
        $parts = ['Matched published catalog product "'.$product->name.'"'];
        if (! empty($filters['category']) && $product->category?->slug === $filters['category']) {
            $parts[] = 'category filter';
        }
        if (! empty($filters['brand']) && $product->brand?->slug === $filters['brand']) {
            $parts[] = 'brand filter';
        }
        if (! empty($filters['max_price'])) {
            $price = $product->defaultVariant()?->price_amount_minor ?? $product->default_price_amount_minor;
            if ($price !== null && $price <= (int) $filters['max_price']) {
                $parts[] = 'within budget';
            }
        }

        return implode('; ', $parts).'. Facts sourced from MySQL catalog.';
    }
}
