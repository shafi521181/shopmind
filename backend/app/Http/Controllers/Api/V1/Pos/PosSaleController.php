<?php

namespace App\Http\Controllers\Api\V1\Pos;

use App\Http\Controllers\Controller;
use App\Models\PosSale;
use App\Models\PosShift;
use App\Services\Pos\PosOfflineSyncService;
use App\Services\Pos\PosReceiptBuilder;
use App\Services\Pos\PosReturnService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PosSaleController extends Controller
{
    public function __construct(
        private readonly PosReturnService $returns,
        private readonly PosOfflineSyncService $offline,
        private readonly PosReceiptBuilder $receipts,
    ) {}

    public function show(PosSale $sale): JsonResponse
    {
        return ApiResponse::data($sale->load(['order.items', 'cart.lines', 'returns']));
    }

    public function receipt(PosSale $sale): JsonResponse
    {
        return ApiResponse::data([
            'receipt_number' => $sale->receipt_number,
            'payload' => $this->receipts->present($sale),
        ]);
    }

    public function returnEligibility(PosSale $sale): JsonResponse
    {
        return ApiResponse::data($this->returns->eligibility($sale));
    }

    public function processReturn(Request $request, PosSale $sale): JsonResponse
    {
        $data = $request->validate([
            'pos_shift_id' => ['required', 'integer', 'exists:pos_shifts,id'],
            'type' => ['required', 'string', 'in:return,exchange'],
            'reason' => ['required', 'string', 'max:255'],
            'lines' => ['required', 'array', 'min:1'],
            'lines.*.product_variant_id' => ['required', 'integer', 'exists:product_variants,id'],
            'lines.*.quantity' => ['required', 'integer', 'min:1'],
            'lines.*.exchange_variant_id' => ['nullable', 'integer', 'exists:product_variants,id'],
        ]);

        $shift = PosShift::query()->findOrFail($data['pos_shift_id']);

        return ApiResponse::data($this->returns->process($sale, $shift, $data, $request->user()), 201);
    }

    public function syncOffline(Request $request): JsonResponse
    {
        $data = $request->validate([
            'client_event_id' => ['required', 'string', 'max:120'],
            'pos_register_id' => ['required', 'integer', 'exists:pos_registers,id'],
            'event_type' => ['required', 'string', 'in:sale'],
            'payload' => ['required', 'array'],
            'payload.lines' => ['required', 'array', 'min:1'],
            'payload.payment_method' => ['required', 'string'],
            'payload.amount_tendered_minor' => ['nullable', 'integer', 'min:0'],
        ]);

        $log = $this->offline->ingest($data, $request->user());

        return ApiResponse::data($log, $log->status === 'applied' ? 201 : 422);
    }
}
