<?php

namespace App\Http\Controllers\Api\V1\Returns;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\ProductReturn;
use App\Services\Returns\RefundService;
use App\Services\Returns\ReturnService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReturnController extends Controller
{
    public function __construct(
        private readonly ReturnService $returns,
        private readonly RefundService $refunds,
    ) {}

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'order_number' => ['required', 'string'],
            'reason_code' => ['nullable', 'string', 'max:64'],
            'customer_note' => ['nullable', 'string'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.order_item_id' => ['required', 'integer', 'exists:order_items,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
        ]);

        $order = Order::query()->where('order_number', $data['order_number'])->firstOrFail();
        if ($request->user()?->isCustomer() && (int) $order->user_id !== (int) $request->user()->id) {
            abort(404);
        }

        $return = $this->returns->request(
            $order,
            $data['items'],
            $request->user(),
            $data['reason_code'] ?? null,
            $data['customer_note'] ?? null,
        );

        return ApiResponse::data($return, 201);
    }

    public function authorizeReturn(Request $request, ProductReturn $productReturn): JsonResponse
    {
        return ApiResponse::data($this->returns->authorize($productReturn, $request->user()));
    }

    public function receive(Request $request, ProductReturn $productReturn): JsonResponse
    {
        return ApiResponse::data($this->returns->markReceived($productReturn, $request->user()));
    }

    public function inspect(Request $request, ProductReturn $productReturn): JsonResponse
    {
        $data = $request->validate([
            'inspections' => ['required', 'array', 'min:1'],
            'inspections.*.return_item_id' => ['nullable', 'integer', 'exists:return_items,id'],
            'inspections.*.result' => ['required', 'in:pass,fail,partial'],
            'inspections.*.notes' => ['nullable', 'string'],
        ]);

        return ApiResponse::data($this->returns->inspect($productReturn, $data['inspections'], $request->user()));
    }

    public function restockDecision(Request $request, ProductReturn $productReturn): JsonResponse
    {
        $data = $request->validate([
            'decision' => ['required', 'in:restock,dispose'],
        ]);

        return ApiResponse::data($this->returns->decideRestock($productReturn, $data['decision'], $request->user()));
    }

    public function approveRefund(Request $request, ProductReturn $productReturn): JsonResponse
    {
        return ApiResponse::data($this->returns->approveRefund($productReturn, $request->user()));
    }

    public function executeRefund(Request $request, ProductReturn $productReturn): JsonResponse
    {
        $data = $request->validate([
            'amount_minor' => ['nullable', 'integer', 'min:1'],
            'idempotency_key' => ['nullable', 'string', 'max:128'],
        ]);

        $order = $productReturn->order ?? Order::query()->findOrFail($productReturn->order_id);
        $amount = (int) ($data['amount_minor'] ?? $this->estimateRefundAmount($productReturn));

        $refund = $this->refunds->execute(
            $order,
            $amount,
            $productReturn,
            $request->user(),
            $data['idempotency_key'] ?? null,
        );

        return ApiResponse::data($refund, 201);
    }

    public function customerIndex(Request $request): JsonResponse
    {
        $page = ProductReturn::query()
            ->where('user_id', $request->user()->id)
            ->with([
                'order:id,order_number',
                'items:id,return_id,order_item_id,quantity',
                'refunds:id,return_id,status,amount_minor,currency_code,posted_at',
            ])
            ->latest('id')
            ->paginate(min(max((int) $request->query('per_page', 10), 1), 20));

        return response()->json([
            'data' => $page->getCollection()->map(fn (ProductReturn $return) => [
                'return_number' => $return->return_number,
                'status' => $return->status,
                'reason_code' => $return->reason_code,
                'customer_note' => $return->customer_note,
                'requested_at' => optional($return->requested_at)?->toIso8601String(),
                'order_number' => $return->order?->order_number,
                'items' => $return->items->map(fn ($item) => [
                    'order_item_id' => $item->order_item_id,
                    'quantity' => $item->quantity,
                ])->values(),
                'refunds' => $return->refunds->map(fn ($refund) => [
                    'status' => $refund->status,
                    'amount_minor' => $refund->amount_minor,
                    'currency_code' => $refund->currency_code,
                    'posted_at' => optional($refund->posted_at)?->toIso8601String(),
                ])->values(),
            ])->values(),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'total' => $page->total(),
            ],
        ]);
    }

    public function staffIndex(Request $request): JsonResponse
    {
        $query = ProductReturn::query()->with(['order:id,order_number', 'items', 'refunds'])->latest('id');
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($orderNumber = $request->query('order_number')) {
            $query->whereHas('order', fn ($o) => $o->where('order_number', $orderNumber));
        }

        return ApiResponse::data($query->paginate(min(max((int) $request->query('per_page', 25), 1), 100)));
    }

    public function show(Request $request, ProductReturn $productReturn): JsonResponse
    {
        if ($request->user()?->isCustomer() && (int) $productReturn->user_id !== (int) $request->user()->id) {
            abort(404);
        }

        return ApiResponse::data($productReturn->load(['items', 'inspections', 'refunds']));
    }

    private function estimateRefundAmount(ProductReturn $return): int
    {
        $return->loadMissing('items.orderItem');
        $total = 0;
        foreach ($return->items as $item) {
            $unit = (int) ($item->orderItem->unit_price_amount_minor ?? 0);
            $total += $unit * (int) $item->quantity;
        }

        return max(1, $total);
    }
}
