<?php

namespace App\Http\Controllers\Api\V1\Catalog;

use App\Http\Controllers\Controller;
use App\Http\Resources\Catalog\BrandResource;
use App\Models\Brand;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublicBrandController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = min(max((int) $request->input('per_page', 50), 1), 100);
        $brands = Brand::query()->active()->withCount($this->publishedProductCount())->orderBy('name')->paginate($perPage);

        return ApiResponse::data(BrandResource::collection($brands));
    }

    public function show(string $slug): JsonResponse
    {
        $brand = Brand::query()->active()->withCount($this->publishedProductCount())->where('slug', $slug)->first();
        if (! $brand) {
            return response()->json(['message' => 'Brand not found.', 'code' => 'not_found'], 404);
        }

        return ApiResponse::data(new BrandResource($brand));
    }

    /** Counts what the public listing can show (published + search-visible). */
    private function publishedProductCount(): array
    {
        return ['products' => fn ($q) => $q->published()->where(function ($v) {
            $v->whereNull('search_visibility')->orWhere('search_visibility', true);
        })];
    }
}
