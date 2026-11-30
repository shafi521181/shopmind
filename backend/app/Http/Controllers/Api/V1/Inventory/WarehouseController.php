<?php

namespace App\Http\Controllers\Api\V1\Inventory;

use App\Http\Controllers\Controller;
use App\Http\Resources\Inventory\WarehouseResource;
use App\Models\Warehouse;
use App\Services\Inventory\WarehouseService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WarehouseController extends Controller
{
    public function __construct(
        private readonly WarehouseService $warehouses,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = Warehouse::query()->with('bins')->orderBy('name');
        if ($q = $request->query('q')) {
            $query->where(function ($b) use ($q): void {
                $b->where('name', 'like', '%'.$q.'%')->orWhere('code', 'like', '%'.$q.'%');
            });
        }
        $items = $query->get();

        return ApiResponse::data(WarehouseResource::collection($items));
    }

    public function show(Warehouse $warehouse): JsonResponse
    {
        return ApiResponse::data(new WarehouseResource($warehouse->load('bins')));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'code' => ['nullable', 'string', 'max:32'],
            'name' => ['required', 'string', 'max:255'],
            'status' => ['sometimes', 'in:active,inactive'],
            'division' => ['nullable', 'string', 'max:64'],
            'district' => ['nullable', 'string', 'max:64'],
            'address' => ['nullable', 'string', 'max:512'],
            'phone' => ['nullable', 'string', 'max:32'],
            'is_default' => ['sometimes', 'boolean'],
        ]);

        $warehouse = $this->warehouses->createWarehouse($data, $request->user());

        return ApiResponse::data(new WarehouseResource($warehouse->load('bins')), 201);
    }

    public function update(Request $request, Warehouse $warehouse): JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'status' => ['sometimes', 'in:active,inactive'],
            'division' => ['nullable', 'string', 'max:64'],
            'district' => ['nullable', 'string', 'max:64'],
            'address' => ['nullable', 'string', 'max:512'],
            'phone' => ['nullable', 'string', 'max:32'],
            'is_default' => ['sometimes', 'boolean'],
        ]);

        $warehouse = $this->warehouses->updateWarehouse($warehouse, $data, $request->user());

        return ApiResponse::data(new WarehouseResource($warehouse->load('bins')));
    }

    public function storeBin(Request $request, Warehouse $warehouse): JsonResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:32'],
            'name' => ['nullable', 'string', 'max:255'],
            'status' => ['sometimes', 'in:active,inactive'],
        ]);

        $bin = $this->warehouses->createBin($warehouse, $data, $request->user());

        return ApiResponse::data([
            'id' => $bin->id,
            'code' => $bin->code,
            'name' => $bin->name,
            'status' => $bin->status,
            'warehouse_id' => $warehouse->id,
        ], 201);
    }
}
