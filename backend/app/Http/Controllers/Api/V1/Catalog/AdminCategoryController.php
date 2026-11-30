<?php

namespace App\Http\Controllers\Api\V1\Catalog;

use App\Http\Controllers\Controller;
use App\Http\Requests\Catalog\StoreCategoryRequest;
use App\Http\Requests\Catalog\SyncCategoryTemplatesRequest;
use App\Http\Requests\Catalog\UpdateCategoryRequest;
use App\Http\Resources\Catalog\CategoryResource;
use App\Models\Category;
use App\Services\Catalog\CategoryService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminCategoryController extends Controller
{
    public function __construct(
        private readonly CategoryService $categories,
    ) {}

    public function index(Request $request): JsonResponse
    {
        if ($request->boolean('light')) {
            $items = Category::query()
                ->select(['id', 'parent_id', 'name', 'slug', 'is_active', 'sort_order'])
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get();

            return ApiResponse::data($items);
        }

        if ($request->boolean('paginated')) {
            $query = Category::query()
                ->with(['parent:id,name,slug', 'specificationTemplates', 'attributes'])
                ->withCount('products');

            if ($q = $request->query('q')) {
                $query->where(function ($b) use ($q): void {
                    $b->where('name', 'like', '%'.$q.'%')->orWhere('slug', 'like', '%'.$q.'%');
                });
            }
            if ($request->filled('is_active')) {
                $query->where('is_active', $request->boolean('is_active'));
            }
            if ($request->filled('parent_id')) {
                $query->where('parent_id', (int) $request->query('parent_id'));
            }

            $sort = (string) $request->query('sort', 'sort_order');
            $dir = strtolower((string) $request->query('dir', 'asc')) === 'desc' ? 'desc' : 'asc';
            $allowed = ['name' => 'name', 'sort_order' => 'sort_order', 'is_active' => 'is_active', 'created_at' => 'created_at'];
            $query->orderBy($allowed[$sort] ?? 'sort_order', $dir)->orderBy('name');

            $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
            $page = max((int) $request->query('page', 1), 1);

            return ApiResponse::data(CategoryResource::collection($query->paginate($perPage, ['*'], 'page', $page)));
        }

        $categories = Category::query()
            ->with(['children', 'specificationTemplates', 'attributes', 'parent'])
            ->withCount('products')
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        return ApiResponse::data(CategoryResource::collection($categories));
    }

    public function bulkVisibility(Request $request): JsonResponse
    {
        abort_unless($request->user()?->hasPermission('catalog.manage'), 403);
        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:200'],
            'ids.*' => ['integer', 'exists:categories,id'],
            'is_active' => ['required', 'boolean'],
        ]);

        $updated = Category::query()->whereIn('id', $data['ids'])->update(['is_active' => (bool) $data['is_active']]);
        app(\App\Services\Audit\AuditLogger::class)->record(
            'catalog.category.bulk_visibility',
            $request->user(),
            null,
            ['ids' => $data['ids'], 'is_active' => (bool) $data['is_active'], 'updated' => $updated],
            $request->user(),
            $request->ip(),
        );

        return ApiResponse::data(['updated' => $updated]);
    }

    public function store(StoreCategoryRequest $request): JsonResponse
    {
        $category = $this->categories->create(
            $request->validated(),
            $request->user(),
            $request->ip(),
            $request->header('X-Correlation-Id'),
        );

        return ApiResponse::data(new CategoryResource($category), 201);
    }

    public function show(Category $category): JsonResponse
    {
        $category->load(['children', 'specificationTemplates', 'attributes', 'parent']);

        return ApiResponse::data(new CategoryResource($category));
    }

    public function update(UpdateCategoryRequest $request, Category $category): JsonResponse
    {
        $category = $this->categories->update(
            $category,
            $request->validated(),
            $request->user(),
            $request->ip(),
            $request->header('X-Correlation-Id'),
        );

        return ApiResponse::data(new CategoryResource($category));
    }

    public function destroy(Request $request, Category $category): JsonResponse
    {
        $this->categories->delete(
            $category,
            $request->user(),
            $request->ip(),
            $request->header('X-Correlation-Id'),
        );

        return ApiResponse::message('Category deleted.');
    }

    public function syncTemplates(SyncCategoryTemplatesRequest $request, Category $category): JsonResponse
    {
        $category = $this->categories->syncSpecificationTemplates($category, $request->validated('templates'));

        return ApiResponse::data(new CategoryResource($category));
    }

    public function syncAttributes(Request $request, Category $category): JsonResponse
    {
        $data = $request->validate([
            'attributes' => ['present', 'array'],
            'attributes.*.attribute_id' => ['required', 'integer', 'exists:attributes,id'],
            'attributes.*.is_required' => ['sometimes', 'boolean'],
            'attributes.*.sort_order' => ['sometimes', 'integer', 'min:0'],
        ]);

        abort_unless($request->user()?->hasPermission('catalog.manage'), 403);

        $category = $this->categories->syncAttributes($category, $data['attributes']);

        return ApiResponse::data(new CategoryResource($category->load(['specificationTemplates', 'attributes'])));
    }
}
