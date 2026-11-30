<?php

namespace App\Http\Controllers\Api\V1\Ai;

use App\Http\Controllers\Controller;
use App\Services\Ai\AiFeatureGate;
use App\Services\Ai\AiSessionService;
use App\Services\Ai\BuyingAdviceService;
use App\Services\Ai\ProductComparisonService;
use App\Services\Ai\ProductQaService;
use App\Services\Ai\RecommendationService;
use App\Services\Ai\SemanticSearchService;
use App\Services\Catalog\ProductQueryService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AiSearchController extends Controller
{
    public function __construct(
        private readonly SemanticSearchService $search,
        private readonly RecommendationService $recommendations,
        private readonly ProductComparisonService $comparison,
        private readonly BuyingAdviceService $advice,
        private readonly ProductQaService $qa,
        private readonly AiSessionService $sessions,
        private readonly ProductQueryService $catalog,
        private readonly AiFeatureGate $features,
    ) {}

    public function search(Request $request): JsonResponse
    {
        $this->features->assert('semantic_search_enabled');
        $data = $request->validate([
            'q' => ['required', 'string', 'max:500'],
            'locale' => ['nullable', 'in:en,bn'],
            'session_token' => ['nullable', 'uuid'],
        ]);

        $session = null;
        if (! empty($data['session_token'])) {
            $session = $this->sessions->findByToken($data['session_token']);
        }

        try {
            $result = $this->search->search(
                $data['q'],
                $data['locale'] ?? 'en',
                $session,
                $request->user(),
            );
        } catch (\Throwable) {
            // Classic search fallback when AI path fails.
            $page = $this->catalog->listPublished(['q' => $data['q'], 'per_page' => 8]);

            return ApiResponse::data([
                'query' => $data['q'],
                'used_catalog_fallback' => true,
                'retrieval_driver' => 'mysql_sql_fallback',
                'products' => collect($page->items())->map(fn ($p) => [
                    'id' => $p->id,
                    'name' => $p->name,
                    'slug' => $p->slug,
                    'price_amount_minor' => $p->default_price_amount_minor,
                    'source' => 'mysql_catalog',
                ])->all(),
                'mode_label' => 'Classic catalog search fallback',
                'is_sandbox' => true,
                'confidence_calibrated' => false,
            ]);
        }

        return ApiResponse::data($result);
    }

    public function recommend(Request $request): JsonResponse
    {
        $data = $request->validate([
            'q' => ['required', 'string', 'max:500'],
            'session_token' => ['required', 'uuid'],
            'budget_minor' => ['nullable', 'integer', 'min:0'],
            'category' => ['nullable', 'string', 'max:120'],
            'brand' => ['nullable', 'string', 'max:120'],
        ]);

        $this->features->assert('recommendations_enabled');
        $session = $this->sessions->findByToken($data['session_token']);

        return ApiResponse::data($this->recommendations->recommend($session, $data['q'], [
            'budget_minor' => $data['budget_minor'] ?? null,
            'category' => $data['category'] ?? null,
            'brand' => $data['brand'] ?? null,
        ]));
    }

    public function compare(Request $request): JsonResponse
    {
        $data = $request->validate([
            'product_ids' => ['required', 'array', 'min:2', 'max:4'],
            'product_ids.*' => ['integer', 'distinct'],
        ]);

        return ApiResponse::data($this->comparison->compare($data['product_ids']));
    }

    public function advise(Request $request): JsonResponse
    {
        $data = $request->validate([
            'q' => ['required', 'string', 'max:500'],
            'session_token' => ['required', 'uuid'],
            'budget_minor' => ['nullable', 'integer', 'min:0'],
        ]);

        $session = $this->sessions->findByToken($data['session_token']);

        return ApiResponse::data($this->advice->advise($session, $data['q'], [
            'budget_minor' => $data['budget_minor'] ?? null,
        ]));
    }

    public function productQuestion(Request $request, int $productId): JsonResponse
    {
        $data = $request->validate([
            'question' => ['required', 'string', 'max:1000'],
            'locale' => ['nullable', 'in:en,bn'],
        ]);

        return ApiResponse::data(
            $this->qa->answer($productId, $data['question'], $data['locale'] ?? 'en')
        );
    }
}
