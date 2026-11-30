<?php

namespace App\Http\Controllers\Api\V1\Catalog;

use App\Enums\ProductStatus;
use App\Exceptions\DomainException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Catalog\BulkUpdateProductsRequest;
use App\Http\Requests\Catalog\StoreProductRequest;
use App\Http\Requests\Catalog\SyncAttributeValuesRequest;
use App\Http\Requests\Catalog\SyncProductRelationsRequest;
use App\Http\Requests\Catalog\SyncSpecificationsRequest;
use App\Http\Requests\Catalog\TransitionProductStatusRequest;
use App\Http\Requests\Catalog\UpdateProductRequest;
use App\Http\Resources\Catalog\AdminProductListResource;
use App\Http\Resources\Catalog\AdminProductResource;
use App\Http\Resources\Catalog\CatalogBulkJobResource;
use App\Models\InventoryBalance;
use App\Models\Product;
use App\Services\Catalog\BulkProductUpdateService;
use App\Services\Catalog\ProductAiAssistService;
use App\Services\Catalog\ProductCatalogService;
use App\Services\Catalog\ProductPublicationService;
use App\Services\Catalog\ProductQueryService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminProductController extends Controller
{
    public function __construct(
        private readonly ProductCatalogService $catalog,
        private readonly ProductPublicationService $publication,
        private readonly ProductQueryService $query,
        private readonly BulkProductUpdateService $bulk,
        private readonly ProductAiAssistService $aiAssist,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $paginator = $this->query->listForStaff($request->only([
            'q', 'status', 'category_id', 'brand_id', 'per_page', 'page',
            'sort', 'dir', 'stock_status', 'min_price', 'max_price',
            'created_from', 'created_to',
        ]));

        return ApiResponse::data(AdminProductListResource::collection($paginator));
    }

    public function summary(Request $request): JsonResponse
    {
        return ApiResponse::data($this->query->staffSummary($request->only([
            'category_id', 'brand_id',
        ])));
    }

    public function store(StoreProductRequest $request): JsonResponse
    {
        $product = $this->catalog->create(
            $request->validated(),
            $request->user(),
            $request->ip(),
            $request->header('X-Correlation-Id'),
        );

        return ApiResponse::data(new AdminProductResource($product), 201);
    }

    public function show(Product $product): JsonResponse
    {
        $product->load([
            'variants.inventoryBalances',
            'brand',
            'category',
            'additionalCategories',
            'media',
            'specifications',
            'attributeValues.attribute',
            'attributeValues.option',
            'relations.relatedProduct:id,name,slug,status',
        ]);

        $inventory = InventoryBalance::query()
            ->with('warehouse:id,name,code')
            ->whereIn('product_variant_id', $product->variants->pluck('id'))
            ->get()
            ->map(fn ($b) => [
                'id' => $b->id,
                'product_variant_id' => $b->product_variant_id,
                'warehouse_id' => $b->warehouse_id,
                'warehouse' => $b->warehouse ? [
                    'id' => $b->warehouse->id,
                    'name' => $b->warehouse->name,
                    'code' => $b->warehouse->code ?? null,
                ] : null,
                'on_hand' => (int) $b->on_hand,
                'reserved' => (int) $b->reserved,
                'available' => (int) $b->on_hand - (int) $b->reserved,
            ])
            ->values();

        return ApiResponse::data(array_merge(
            (new AdminProductResource($product))->resolve(),
            ['inventory_balances' => $inventory],
        ));
    }

    public function update(UpdateProductRequest $request, Product $product): JsonResponse
    {
        $product = $this->catalog->update(
            $product,
            $request->validated(),
            $request->user(),
            $request->ip(),
            $request->header('X-Correlation-Id'),
        );

        return ApiResponse::data(new AdminProductResource($product));
    }

    public function destroy(Request $request, Product $product): JsonResponse
    {
        $this->catalog->delete(
            $product,
            $request->user(),
            $request->ip(),
            $request->header('X-Correlation-Id'),
        );

        return ApiResponse::message('Product deleted.');
    }

    public function transition(TransitionProductStatusRequest $request, Product $product): JsonResponse
    {
        $product = $this->publication->transition(
            $product,
            ProductStatus::from($request->validated('status')),
            $request->user(),
            $request->ip(),
            $request->header('X-Correlation-Id'),
        );

        return ApiResponse::data(new AdminProductResource($product));
    }

    public function syncSpecifications(SyncSpecificationsRequest $request, Product $product): JsonResponse
    {
        $product = $this->catalog->syncSpecifications($product, $request->validated('specifications'));

        return ApiResponse::data(new AdminProductResource($product->load(['variants', 'brand', 'category', 'media', 'specifications'])));
    }

    public function syncAttributeValues(SyncAttributeValuesRequest $request, Product $product): JsonResponse
    {
        $product = $this->catalog->syncAttributeValues($product, $request->validated('attribute_values'));

        return ApiResponse::data(new AdminProductResource($product->load(['variants', 'attributeValues'])));
    }

    public function bulkUpdate(BulkUpdateProductsRequest $request): JsonResponse
    {
        $job = $this->bulk->enqueue(
            $request->validated(),
            $request->user(),
            $request->ip(),
            $request->header('X-Correlation-Id'),
        );

        return ApiResponse::data(new CatalogBulkJobResource($job), 202);
    }

    public function bulkShow(Request $request, string $jobUuid): JsonResponse
    {
        $job = \App\Models\CatalogBulkJob::query()->where('job_uuid', $jobUuid)->firstOrFail();
        if ((int) $job->requested_by !== (int) $request->user()->id && $request->user()->staff_role?->value !== 'admin') {
            throw new DomainException('You can only open your own bulk jobs.', 403, 'forbidden_job');
        }

        return ApiResponse::data(new CatalogBulkJobResource($job));
    }

    public function duplicate(Request $request, Product $product): JsonResponse
    {
        $copy = $this->catalog->duplicate(
            $product,
            $request->user(),
            $request->ip(),
            $request->header('X-Correlation-Id'),
        );

        return ApiResponse::data(new AdminProductResource($copy), 201);
    }

    public function syncRelations(SyncProductRelationsRequest $request, Product $product): JsonResponse
    {
        $product = $this->catalog->syncRelations($product, $request->validated('relations'));

        return ApiResponse::data(new AdminProductResource(
            $product->load(['variants', 'brand', 'category', 'additionalCategories', 'relations.relatedProduct']),
        ));
    }

    public function aiSuggest(Request $request, Product $product): JsonResponse
    {
        $data = $request->validate([
            'kind' => ['required', 'in:description,seo'],
        ]);

        $product->load(['brand', 'category']);

        return ApiResponse::data($this->aiAssist->suggest(
            $product,
            $data['kind'],
            $request->user(),
            $request->ip(),
        ));
    }
}
