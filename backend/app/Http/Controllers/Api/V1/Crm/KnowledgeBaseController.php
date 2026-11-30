<?php

namespace App\Http\Controllers\Api\V1\Crm;

use App\Http\Controllers\Controller;
use App\Models\KbArticle;
use App\Models\KbCategory;
use App\Services\Crm\KnowledgeBaseService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class KnowledgeBaseController extends Controller
{
    public function __construct(
        private readonly KnowledgeBaseService $kb,
    ) {}

    public function search(Request $request): JsonResponse
    {
        $data = $request->validate([
            'q' => ['nullable', 'string', 'max:200'],
        ]);

        return ApiResponse::data($this->kb->search($data['q'] ?? '', 20));
    }

    public function show(string $slug): JsonResponse
    {
        return ApiResponse::data($this->kb->publicShow($slug));
    }

    public function storeCategory(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'slug' => ['nullable', 'string', 'max:120'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);

        return ApiResponse::data($this->kb->createCategory($data), 201);
    }

    public function storeArticle(Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'body' => ['required', 'string'],
            'slug' => ['nullable', 'string', 'max:200'],
            'excerpt' => ['nullable', 'string', 'max:500'],
            'kb_category_id' => ['nullable', 'integer', 'exists:kb_categories,id'],
            'tags' => ['nullable', 'array'],
            'status' => ['nullable', 'in:draft,published'],
        ]);

        return ApiResponse::data($this->kb->createArticle($data, $request->user()), 201);
    }

    public function publish(Request $request, KbArticle $article): JsonResponse
    {
        return ApiResponse::data($this->kb->publish($article, $request->user()));
    }

    public function categories(): JsonResponse
    {
        return ApiResponse::data(KbCategory::query()->where('is_published', true)->orderBy('sort_order')->get());
    }
}
