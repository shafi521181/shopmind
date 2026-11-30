<?php

namespace App\Http\Controllers\Api\V1\Ai;

use App\Exceptions\DomainException;
use App\Http\Controllers\Controller;
use App\Services\Search\Visual\VisualSearchService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicVisualSearchController extends Controller
{
    public function __construct(private readonly VisualSearchService $visual) {}

    public function status(): JsonResponse
    {
        return ApiResponse::data([
            'enabled' => $this->visual->enabled(),
            'visual_available' => $this->visual->available(),
            'feature_kind' => 'deterministic_histogram_edge',
            'neural_quality' => 'UNVERIFIED',
            'live_ai_authorized' => (bool) config('shopmind.ai.live_calls_authorized'),
            'retains_uploads' => false,
            'allowed_mimes' => ['image/jpeg', 'image/png', 'image/webp'],
            'max_upload_bytes' => (int) config('shopmind.ai.visual_search.max_upload_bytes', 5_242_880),
            'note' => 'Local non-neural image fingerprints only. Neural visual-search quality is UNVERIFIED.',
        ]);
    }

    public function search(Request $request): JsonResponse
    {
        $request->validate([
            'image' => ['required', 'file'],
            'category' => ['nullable', 'string', 'max:120'],
            'brand' => ['nullable', 'string', 'max:120'],
            'min_price' => ['nullable', 'integer', 'min:0'],
            'max_price' => ['nullable', 'integer', 'min:0'],
            'availability' => ['nullable', 'string', 'max:64'],
            'on_sale' => ['nullable', 'boolean'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:24'],
        ]);

        try {
            $payload = $this->visual->searchUpload(
                $request->file('image'),
                $request->only(['category', 'brand', 'min_price', 'max_price', 'availability', 'on_sale', 'limit']),
            );
        } catch (DomainException $exception) {
            return response()->json([
                'message' => $exception->getMessage(),
                'code' => $exception->errorCode(),
            ], $exception->status());
        }

        return ApiResponse::data($payload);
    }
}
