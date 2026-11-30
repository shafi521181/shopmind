<?php

namespace App\Http\Controllers\Api\V1\Catalog;

use App\Http\Controllers\Controller;
use App\Services\Ai\Reviews\ProductReviewSummaryService;
use App\Services\Catalog\ProductQueryService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class PublicProductReviewSummaryController extends Controller
{
    public function __construct(
        private readonly ProductQueryService $catalog,
        private readonly ProductReviewSummaryService $summaries,
    ) {}

    public function show(string $slug): JsonResponse
    {
        $product = $this->catalog->findPublishedBySlug($slug);
        if (! $product) {
            return response()->json(['message' => 'Product not found.', 'code' => 'not_found'], 404);
        }

        return ApiResponse::data($this->summaries->publicPayload($product));
    }
}
