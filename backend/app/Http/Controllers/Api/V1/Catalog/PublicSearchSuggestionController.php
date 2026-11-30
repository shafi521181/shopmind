<?php

namespace App\Http\Controllers\Api\V1\Catalog;

use App\Http\Controllers\Controller;
use App\Services\Catalog\CatalogSuggestionService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicSearchSuggestionController extends Controller
{
    public function __construct(
        private readonly CatalogSuggestionService $suggestions,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'q' => ['nullable', 'string', 'max:80'],
        ]);

        return ApiResponse::data($this->suggestions->suggest((string) ($validated['q'] ?? '')));
    }
}
