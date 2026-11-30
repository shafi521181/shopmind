<?php

namespace App\Http\Controllers\Api\V1\Inventory;

use App\Http\Controllers\Controller;
use App\Http\Resources\Inventory\PurchaseOrderResource;
use App\Models\PurchaseOrder;
use App\Services\Inventory\PurchaseOrderService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PurchaseOrderController extends Controller
{
    public function __construct(
        private readonly PurchaseOrderService $purchaseOrders,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = PurchaseOrder::query()->with('lines')->orderByDesc('id');
        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }

        return ApiResponse::data(PurchaseOrderResource::collection($query->paginate(20)));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'supplier_id' => ['required', 'integer', 'exists:suppliers,id'],
            'warehouse_id' => ['required', 'integer', 'exists:warehouses,id'],
            'currency_code' => ['sometimes', 'string', 'size:3'],
            'expected_at' => ['nullable', 'date'],
            'tax_amount_minor' => ['sometimes', 'integer', 'min:0'],
            'idempotency_key' => ['nullable', 'string', 'max:128'],
            'lines' => ['required', 'array', 'min:1'],
            'lines.*.product_variant_id' => ['required', 'integer', 'exists:product_variants,id'],
            'lines.*.quantity_ordered' => ['required', 'integer', 'min:1'],
            'lines.*.unit_cost_amount_minor' => ['required', 'integer', 'min:0'],
        ]);

        $po = $this->purchaseOrders->create($data, $request->user());

        return ApiResponse::data(new PurchaseOrderResource($po), 201);
    }

    public function show(PurchaseOrder $purchaseOrder): JsonResponse
    {
        return ApiResponse::data(new PurchaseOrderResource($purchaseOrder->load('lines')));
    }

    public function submit(Request $request, PurchaseOrder $purchaseOrder): JsonResponse
    {
        $po = $this->purchaseOrders->submit($purchaseOrder, $request->user());

        return ApiResponse::data(new PurchaseOrderResource($po));
    }

    public function cancel(Request $request, PurchaseOrder $purchaseOrder): JsonResponse
    {
        $po = $this->purchaseOrders->cancel($purchaseOrder, $request->user());

        return ApiResponse::data(new PurchaseOrderResource($po));
    }
}
