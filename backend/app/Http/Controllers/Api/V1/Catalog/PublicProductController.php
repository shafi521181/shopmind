<?php

namespace App\Http\Controllers\Api\V1\Catalog;

use App\Http\Controllers\Controller;
use App\Http\Resources\Catalog\ProductCardResource;
use App\Http\Resources\Catalog\ProductDetailResource;
use App\Services\B2b\CompanyService;
use App\Services\B2b\CorporatePricingService;
use App\Services\Catalog\CatalogRecommendationService;
use App\Services\Catalog\ProductQueryService;
use App\Support\ApiResponse;
use App\Support\Shopper;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicProductController extends Controller
{
    public function __construct(
        private readonly ProductQueryService $query,
        private readonly CompanyService $companies,
        private readonly CorporatePricingService $corporatePricing,
        private readonly CatalogRecommendationService $recommendations,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $filters = $request->only([
            'q', 'category', 'brand', 'min_price', 'max_price', 'sort', 'per_page', 'featured', 'on_sale', 'availability',
        ]);
        if ($request->filled('attribute')) {
            $filters['attribute'] = $request->input('attribute');
        }

        $paginator = $this->query->listPublished($filters);

        return ApiResponse::data(
            ProductCardResource::collection($paginator),
        );
    }

    public function show(Request $request, string $slug): JsonResponse
    {
        $product = $this->query->findPublishedBySlug($slug);
        if (! $product) {
            return response()->json(['message' => 'Product not found.', 'code' => 'not_found'], 404);
        }

        $shopper = Shopper::customer($request->user());
        $company = $this->companies->eligibleCompanyForUser($shopper);
        if ($company && $product->relationLoaded('variants')) {
            foreach ($product->variants as $variant) {
                $resolved = $this->corporatePricing->resolveUnitPrice($company, $variant, 1);
                if ($resolved['pricing_source'] !== 'catalog') {
                    $variant->setAttribute('b2b_pricing', [
                        'unit_price_amount_minor' => $resolved['unit_price_amount_minor'],
                        'pricing_source' => $resolved['pricing_source'],
                        'currency_code' => $resolved['currency_code'],
                        'company_id' => $company->id,
                    ]);
                }
            }
        }

        return ApiResponse::data(new ProductDetailResource($product));
    }

    public function facets(Request $request): JsonResponse
    {
        $filters = $request->only(['q', 'category', 'brand', 'min_price', 'max_price', 'featured', 'on_sale', 'availability']);
        if ($request->filled('attribute')) {
            $filters['attribute'] = $request->input('attribute');
        }

        return ApiResponse::data($this->query->facets($filters));
    }

    /** Deterministic PDP recommendations — no paid embeddings. */
    public function recommendationsForProduct(Request $request, string $slug): JsonResponse
    {
        $data = $request->validate([
            'limit' => ['nullable', 'integer', 'min:1', 'max:24'],
        ]);

        $product = $this->query->findPublishedBySlug($slug);
        if (! $product) {
            return response()->json(['message' => 'Product not found.', 'code' => 'not_found'], 404);
        }

        $shopper = Shopper::customer($request->user());

        return ApiResponse::data($this->recommendations->forProduct(
            $product,
            $shopper,
            ['limit' => (int) ($data['limit'] ?? 8)],
        ));
    }

    /** Home / context recommendations — popularity + consent-gated personalization. */
    public function recommendations(Request $request): JsonResponse
    {
        $data = $request->validate([
            'context' => ['nullable', 'string', 'max:64'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:24'],
            'exclude_ids' => ['nullable', 'array', 'max:50'],
            'exclude_ids.*' => ['integer'],
        ]);

        $shopper = Shopper::customer($request->user());

        return ApiResponse::data($this->recommendations->forContext(
            $data['context'] ?? 'home',
            $shopper,
            [
                'limit' => (int) ($data['limit'] ?? 8),
                'exclude_ids' => $data['exclude_ids'] ?? [],
            ],
        ));
    }
}
