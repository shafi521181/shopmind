<?php

namespace App\Http\Controllers\Api\V1\Inventory;

use App\Http\Controllers\Controller;
use App\Models\InventoryAdjustment;
use App\Services\Inventory\AdjustmentService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdjustmentController extends Controller
{
    public function __construct(
        private readonly AdjustmentService $adjustments,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = InventoryAdjustment::query()
            ->with(['warehouse:id,code,name', 'variant:id,sku,name'])
            ->latest('id');
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($request->filled('warehouse_id')) {
            $query->where('warehouse_id', $request->integer('warehouse_id'));
        }

        $perPage = min(max((int) $request->input('per_page', 25), 1), 100);

        return ApiResponse::data($query->paginate($perPage));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'warehouse_id' => ['required', 'integer', 'exists:warehouses,id'],
            'product_variant_id' => ['required', 'integer', 'exists:product_variants,id'],
            'warehouse_bin_id' => ['nullable', 'integer', 'exists:warehouse_bins,id'],
            'quantity_delta' => ['required', 'integer', 'not_in:0'],
            'classification' => ['sometimes', 'in:on_hand,damaged,quarantine,blocked'],
            'reason_code' => ['required', 'string', 'max:64'],
            'notes' => ['nullable', 'string'],
            'idempotency_key' => ['nullable', 'string', 'max:128'],
        ]);

        $adjustment = $this->adjustments->request($data, $request->user());

        return ApiResponse::data($adjustment, $adjustment->status === 'pending_approval' ? 202 : 201);
    }

    public function reclassify(Request $request): JsonResponse
    {
        $data = $request->validate([
            'warehouse_id' => ['required', 'integer', 'exists:warehouses,id'],
            'product_variant_id' => ['required', 'integer', 'exists:product_variants,id'],
            'warehouse_bin_id' => ['nullable', 'integer', 'exists:warehouse_bins,id'],
            'quantity' => ['required', 'integer', 'min:1'],
            'from' => ['required', 'in:on_hand,damaged,quarantine,blocked'],
            'to' => ['required', 'in:on_hand,damaged,quarantine,blocked', 'different:from'],
            'reason_code' => ['required', 'string', 'max:64'],
        ]);

        $adjustment = $this->adjustments->reclassify($data, $request->user());

        return ApiResponse::data($adjustment, 201);
    }

    public function approve(Request $request, InventoryAdjustment $adjustment): JsonResponse
    {
        $data = $request->validate(['note' => ['nullable', 'string']]);
        $adjustment = $this->adjustments->approve($adjustment, $request->user(), $data['note'] ?? null);

        return ApiResponse::data($adjustment);
    }

    public function reject(Request $request, InventoryAdjustment $adjustment): JsonResponse
    {
        $data = $request->validate(['note' => ['nullable', 'string']]);
        $adjustment = $this->adjustments->reject($adjustment, $request->user(), $data['note'] ?? null);

        return ApiResponse::data($adjustment);
    }
}
