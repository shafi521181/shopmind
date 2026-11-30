<?php

namespace App\Http\Controllers\Api\V1\Ai;

use App\Http\Controllers\Controller;
use App\Services\Ai\Forecasting\DemandForecastService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminDemandForecastController extends Controller
{
    public function __construct(private readonly DemandForecastService $forecasts) {}

    public function meta(): JsonResponse
    {
        return ApiResponse::data($this->forecasts->meta());
    }

    public function index(Request $request): JsonResponse
    {
        $filters = $request->only([
            'warehouse_id', 'product_id', 'product_variant_id', 'horizon_days', 'stockout_risk', 'q', 'per_page',
        ]);
        $page = $this->forecasts->paginate($filters);
        $rows = collect($page->items())->map(fn ($row) => $this->forecasts->toArray($row))->values();

        return ApiResponse::data($rows, 200, [
            'current_page' => $page->currentPage(),
            'per_page' => $page->perPage(),
            'total' => $page->total(),
            'last_page' => $page->lastPage(),
            'advisory_only' => true,
            'accuracy_status' => 'not_backtested',
        ]);
    }

    public function generate(Request $request): JsonResponse
    {
        $data = $request->validate([
            'warehouse_id' => ['nullable', 'integer', 'min:1'],
            'product_variant_id' => ['nullable', 'integer', 'min:1'],
            'sync' => ['sometimes', 'boolean'],
        ]);

        if (! empty($data['sync'])) {
            $report = $this->forecasts->generateBatch(
                isset($data['warehouse_id']) ? (int) $data['warehouse_id'] : null,
                isset($data['product_variant_id']) ? (int) $data['product_variant_id'] : null,
            );

            return ApiResponse::data([
                'mode' => 'sync',
                'queued' => false,
                'report' => $report,
                'advisory_only' => true,
                'inventory_mutated' => false,
                'live_ai_called' => false,
            ]);
        }

        $queued = $this->forecasts->queueGeneration(
            isset($data['warehouse_id']) ? (int) $data['warehouse_id'] : null,
            isset($data['product_variant_id']) ? (int) $data['product_variant_id'] : null,
        );

        return ApiResponse::data([
            'mode' => 'async',
            'queued' => $queued,
            'advisory_only' => true,
            'inventory_mutated' => false,
            'live_ai_called' => false,
            'note' => $queued
                ? 'Forecast batch queued. Results are advisory only and do not create purchase orders.'
                : 'Forecast generation was rate-limited or disabled.',
        ]);
    }
}
