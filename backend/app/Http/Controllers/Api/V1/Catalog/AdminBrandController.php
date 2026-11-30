<?php

namespace App\Http\Controllers\Api\V1\Catalog;

use App\Http\Controllers\Controller;
use App\Http\Requests\Catalog\StoreBrandRequest;
use App\Http\Requests\Catalog\UpdateBrandRequest;
use App\Http\Resources\Catalog\BrandResource;
use App\Models\Brand;
use App\Services\Catalog\BrandService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminBrandController extends Controller
{
    public function __construct(
        private readonly BrandService $brands,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = Brand::query()->withCount('products');
        if ($q = $request->query('q')) {
            $query->where(function ($builder) use ($q): void {
                $builder->where('name', 'like', '%'.$q.'%')
                    ->orWhere('slug', 'like', '%'.$q.'%');
            });
        }
        if ($request->filled('is_active')) {
            $query->where('is_active', $request->boolean('is_active'));
        }
        $sort = (string) $request->query('sort', 'name');
        $dir = strtolower((string) $request->query('dir', 'asc')) === 'desc' ? 'desc' : 'asc';
        $allowed = ['name' => 'name', 'is_active' => 'is_active', 'created_at' => 'created_at', 'updated_at' => 'updated_at'];
        $column = $allowed[$sort] ?? 'name';
        $query->orderBy($column, $dir)->orderBy('id');

        $perPage = min(max((int) $request->input('per_page', 25), 1), 100);
        $page = max((int) $request->input('page', 1), 1);
        $brands = $query->paginate($perPage, ['*'], 'page', $page);

        return ApiResponse::data(BrandResource::collection($brands));
    }

    public function bulkVisibility(Request $request): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('catalog.manage'), 403);
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:200'],
            'ids.*' => ['integer', 'exists:brands,id'],
            'is_active' => ['required', 'boolean'],
        ]);

        $updated = Brand::query()->whereIn('id', $data['ids'])->update(['is_active' => (bool) $data['is_active']]);
        app(\App\Services\Audit\AuditLogger::class)->record(
            'catalog.brand.bulk_visibility',
            $request->user(),
            null,
            ['ids' => $data['ids'], 'is_active' => (bool) $data['is_active'], 'updated' => $updated],
            $request->user(),
            $request->ip(),
        );

        return ApiResponse::data(['updated' => $updated]);
    }

    public function store(StoreBrandRequest $request): JsonResponse
    {
        $brand = $this->brands->create(
            $request->validated(),
            $request->user(),
            $request->ip(),
            $request->header('X-Correlation-Id'),
        );

        return ApiResponse::data(new BrandResource($brand), 201);
    }

    public function show(Brand $brand): JsonResponse
    {
        $brand->loadCount('products')->load(['products' => fn ($q) => $q->select(['id', 'brand_id', 'name', 'slug', 'status'])->latest('id')->limit(20)]);

        return ApiResponse::data(new BrandResource($brand));
    }

    public function update(UpdateBrandRequest $request, Brand $brand): JsonResponse
    {
        $brand = $this->brands->update(
            $brand,
            $request->validated(),
            $request->user(),
            $request->ip(),
            $request->header('X-Correlation-Id'),
        );

        return ApiResponse::data(new BrandResource($brand));
    }

    public function destroy(Request $request, Brand $brand): JsonResponse
    {
        $this->brands->delete(
            $brand,
            $request->user(),
            $request->ip(),
            $request->header('X-Correlation-Id'),
        );

        return ApiResponse::message('Brand deleted.');
    }
}
