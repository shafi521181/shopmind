<?php

namespace App\Http\Controllers\Api\V1\Catalog;

use App\Http\Controllers\Controller;
use App\Http\Resources\Catalog\CategoryResource;
use App\Models\Category;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicCategoryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        if ($request->boolean('homepage')) {
            $homepage = Category::query()
                ->active()
                ->where('show_on_homepage', true)
                ->orderBy('sort_order')
                ->orderBy('name')
                ->limit(Category::HOMEPAGE_LIMIT)
                ->get();

            return ApiResponse::data(CategoryResource::collection($homepage));
        }

        $roots = Category::query()
            ->active()
            ->whereNull('parent_id')
            ->with(['children' => fn ($q) => $q->active()->orderBy('sort_order')])
            ->orderBy('sort_order')
            ->get();

        return ApiResponse::data(CategoryResource::collection($roots));
    }

    public function show(string $slug): JsonResponse
    {
        $category = Category::query()
            ->active()
            ->where('slug', $slug)
            ->with([
                'children' => fn ($q) => $q->active()->orderBy('sort_order'),
                'specificationTemplates',
                'attributes',
            ])
            ->first();

        if (! $category) {
            return response()->json(['message' => 'Category not found.', 'code' => 'not_found'], 404);
        }

        return ApiResponse::data(new CategoryResource($category));
    }
}
