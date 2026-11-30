<?php

namespace App\Http\Controllers\Api\V1\Inventory;

use App\Http\Controllers\Controller;
use App\Models\StockTransfer;
use App\Services\Inventory\TransferService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TransferController extends Controller
{
    public function __construct(
        private readonly TransferService $transfers,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $query = StockTransfer::query()->with(['fromWarehouse:id,name', 'toWarehouse:id,name', 'lines'])->latest('id');
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        return ApiResponse::data($query->paginate(25));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'from_warehouse_id' => ['required', 'integer', 'exists:warehouses,id'],
            'to_warehouse_id' => ['required', 'integer', 'exists:warehouses,id', 'different:from_warehouse_id'],
            'notes' => ['nullable', 'string'],
            'idempotency_key' => ['nullable', 'string', 'max:128'],
            'lines' => ['required', 'array', 'min:1'],
            'lines.*.product_variant_id' => ['required', 'integer', 'exists:product_variants,id'],
            'lines.*.quantity_sent' => ['required', 'integer', 'min:1'],
        ]);

        $transfer = $this->transfers->create($data, $request->user());

        return ApiResponse::data($transfer, 201);
    }

    public function ship(Request $request, StockTransfer $transfer): JsonResponse
    {
        return ApiResponse::data($this->transfers->ship($transfer, $request->user()));
    }

    public function receive(Request $request, StockTransfer $transfer): JsonResponse
    {
        $data = $request->validate([
            'received' => ['sometimes', 'array'],
            'received.*' => ['integer', 'min:0'],
        ]);

        return ApiResponse::data($this->transfers->receive($transfer, $request->user(), $data['received'] ?? null));
    }

    public function cancel(Request $request, StockTransfer $transfer): JsonResponse
    {
        return ApiResponse::data($this->transfers->cancel($transfer, $request->user()));
    }

    public function show(StockTransfer $transfer): JsonResponse
    {
        return ApiResponse::data($transfer->load('lines'));
    }
}
