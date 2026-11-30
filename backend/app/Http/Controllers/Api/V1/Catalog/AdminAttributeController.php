<?php

namespace App\Http\Controllers\Api\V1\Catalog;

use App\Http\Controllers\Controller;
use App\Http\Requests\Catalog\StoreAttributeRequest;
use App\Http\Requests\Catalog\UpdateAttributeRequest;
use App\Http\Resources\Catalog\AttributeResource;
use App\Models\Attribute;
use App\Services\Catalog\AttributeService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminAttributeController extends Controller
{
    public function __construct(
        private readonly AttributeService $attributes,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = Attribute::query()->with(['options', 'group'])->withCount('productValues');

        if ($q = $request->query('q')) {
            $query->where(function ($b) use ($q): void {
                $b->where('name', 'like', '%'.$q.'%')
                    ->orWhere('code', 'like', '%'.$q.'%')
                    ->orWhereHas('options', fn ($o) => $o->where('label', 'like', '%'.$q.'%'));
            });
        }
        if ($type = $request->query('type')) {
            $query->where('type', $type);
        }
        if ($request->filled('attribute_group_id')) {
            $query->where('attribute_group_id', (int) $request->query('attribute_group_id'));
        }
        if ($request->filled('is_active')) {
            $query->where('is_active', $request->boolean('is_active'));
        }

        $sort = (string) $request->query('sort', 'sort_order');
        $dir = strtolower((string) $request->query('dir', 'asc')) === 'desc' ? 'desc' : 'asc';
        $allowed = ['name' => 'name', 'code' => 'code', 'sort_order' => 'sort_order', 'type' => 'type'];
        $query->orderBy($allowed[$sort] ?? 'sort_order', $dir)->orderBy('name');

        if ($request->boolean('paginated')) {
            $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
            $page = max((int) $request->query('page', 1), 1);

            return ApiResponse::data(AttributeResource::collection($query->paginate($perPage, ['*'], 'page', $page)));
        }

        return ApiResponse::data(AttributeResource::collection($query->get()));
    }

    public function store(StoreAttributeRequest $request): JsonResponse
    {
        $attribute = $this->attributes->create(
            $request->validated(),
            $request->user(),
            $request->ip(),
            $request->header('X-Correlation-Id'),
        );

        return ApiResponse::data(new AttributeResource($attribute), 201);
    }

    public function show(Attribute $attribute): JsonResponse
    {
        return ApiResponse::data(new AttributeResource($attribute->load(['options', 'group'])->loadCount('productValues')));
    }

    public function update(UpdateAttributeRequest $request, Attribute $attribute): JsonResponse
    {
        $attribute = $this->attributes->update(
            $attribute,
            $request->validated(),
            $request->user(),
            $request->ip(),
            $request->header('X-Correlation-Id'),
        );

        return ApiResponse::data(new AttributeResource($attribute));
    }

    public function destroy(Request $request, Attribute $attribute): JsonResponse
    {
        $this->attributes->delete(
            $attribute,
            $request->user(),
            $request->ip(),
            $request->header('X-Correlation-Id'),
        );

        return ApiResponse::message('Attribute deleted.');
    }
}
