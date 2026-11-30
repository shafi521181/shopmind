<?php

namespace App\Http\Controllers\Api\V1\Inventory;

use App\Http\Controllers\Controller;
use App\Models\InventoryAlert;
use App\Services\Inventory\LowStockService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AlertController extends Controller
{
    public function __construct(
        private readonly LowStockService $lowStock,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = InventoryAlert::query()->orderByDesc('triggered_at');
        if ($request->filled('status')) {
            $query->where('status', $request->string('status'));
        }
        if ($request->filled('warehouse_id')) {
            $query->where('warehouse_id', $request->integer('warehouse_id'));
        }

        return ApiResponse::data($query->paginate(50));
    }

    public function acknowledge(InventoryAlert $alert): JsonResponse
    {
        $alert->update(['status' => 'acknowledged']);

        return ApiResponse::data($alert->fresh());
    }

    public function replenishment(Request $request): JsonResponse
    {
        $warehouseId = $request->filled('warehouse_id') ? $request->integer('warehouse_id') : null;

        return ApiResponse::data($this->lowStock->replenishmentSuggestions($warehouseId));
    }
}
