<?php

namespace App\Http\Controllers\Api\V1\Inventory;

use App\Http\Controllers\Controller;
use App\Models\CycleCount;
use App\Services\Inventory\CycleCountService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CycleCountController extends Controller
{
    public function __construct(
        private readonly CycleCountService $cycleCounts,
    ) {}

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'warehouse_id' => ['required', 'integer', 'exists:warehouses,id'],
            'lines' => ['required', 'array', 'min:1'],
            'lines.*.product_variant_id' => ['required', 'integer', 'exists:product_variants,id'],
            'lines.*.warehouse_bin_id' => ['nullable', 'integer', 'exists:warehouse_bins,id'],
            'lines.*.counted_quantity' => ['required', 'integer', 'min:0'],
        ]);

        return ApiResponse::data($this->cycleCounts->create($data, $request->user()), 201);
    }

    public function post(Request $request, CycleCount $cycleCount): JsonResponse
    {
        return ApiResponse::data($this->cycleCounts->post($cycleCount, $request->user()));
    }

    public function show(CycleCount $cycleCount): JsonResponse
    {
        return ApiResponse::data($cycleCount->load('lines'));
    }
}
