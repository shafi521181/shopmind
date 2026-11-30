<?php

namespace App\Http\Controllers\Api\V1\Catalog;

use App\Http\Controllers\Controller;
use App\Http\Requests\Catalog\StoreVariantRequest;
use App\Http\Requests\Catalog\UpdateVariantRequest;
use App\Http\Resources\Catalog\ProductVariantResource;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Services\Catalog\ProductCatalogService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminVariantController extends Controller
{
    public function __construct(
        private readonly ProductCatalogService $catalog,
    ) {}

    public function store(StoreVariantRequest $request, Product $product): JsonResponse
    {
        $variant = $this->catalog->createVariant($product, $request->validated());

        return ApiResponse::data(new ProductVariantResource($variant), 201);
    }

    public function update(UpdateVariantRequest $request, Product $product, ProductVariant $variant): JsonResponse
    {
        $this->assertOwns($product, $variant);

        $variant = $this->catalog->updateVariant(
            $variant,
            $request->validated(),
            $request->user(),
            $request->ip(),
            $request->header('X-Correlation-Id'),
        );

        return ApiResponse::data(new ProductVariantResource($variant));
    }

    public function destroy(Request $request, Product $product, ProductVariant $variant): JsonResponse
    {
        $this->assertOwns($product, $variant);

        $this->catalog->deleteVariant(
            $variant,
            $request->user(),
            $request->ip(),
            $request->header('X-Correlation-Id'),
        );

        return ApiResponse::message('Variant deleted.');
    }

    private function assertOwns(Product $product, ProductVariant $variant): void
    {
        abort_unless((int) $variant->product_id === (int) $product->id, 404);
    }
}
