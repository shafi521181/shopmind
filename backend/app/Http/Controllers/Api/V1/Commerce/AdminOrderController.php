<?php

namespace App\Http\Controllers\Api\V1\Commerce;

use App\Enums\PaymentStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\Commerce\AdminOrderListResource;
use App\Http\Resources\Commerce\OrderResource;
use App\Models\Order;
use App\Models\OrderNote;
use App\Services\Audit\AuditLogger;
use App\Services\Commerce\OrderService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminOrderController extends Controller
{
    public function __construct(
        private readonly OrderService $orders,
    ) {}

    public function index(Request $request): JsonResponse
    {
        $paginator = $this->orders->listForAdmin($request->only([
            'status', 'payment_status', 'fulfillment_status', 'queue', 'q', 'per_page', 'page',
            'sort', 'dir', 'placed_from', 'placed_to',
        ]));

        return ApiResponse::data(AdminOrderListResource::collection($paginator));
    }

    public function summary(Request $request): JsonResponse
    {
        return ApiResponse::data($this->orders->adminSummary($request->only([
            'placed_from', 'placed_to',
        ])));
    }

    public function show(string $orderNumber): JsonResponse
    {
        $order = Order::query()
            ->where('order_number', $orderNumber)
            ->with([
                'user:id,name,email',
                'warehouse:id,name,code',
                'items.reservation',
                'statusHistories.actor:id,name',
                'paymentAttempts',
                'shipments',
                'allocations',
                'pickTasks.lines',
                'notes.author:id,name',
                'returns:id,order_id,return_number,status,reason_code,requested_at',
            ])
            ->firstOrFail();

        return ApiResponse::data(new OrderResource($order));
    }

    public function packingSlip(string $orderNumber): JsonResponse
    {
        $order = Order::query()
            ->where('order_number', $orderNumber)
            ->with(['user:id,name,email', 'items', 'shipments'])
            ->firstOrFail();

        return ApiResponse::data([
            'order_number' => $order->order_number,
            'placed_at' => optional($order->placed_at)?->toIso8601String(),
            'customer' => $order->user ? ['name' => $order->user->name, 'email' => $order->user->email] : ['email' => $order->guest_email],
            'shipping_address' => $order->shipping_address_snapshot,
            'items' => $order->items->map(fn ($i) => [
                'sku' => $i->sku,
                'name' => $i->name_snapshot,
                'quantity' => $i->quantity,
                'unit_price_amount_minor' => $i->unit_price_amount_minor,
                'line_total_amount_minor' => $i->line_total_amount_minor,
            ])->values(),
            'total_amount_minor' => $order->total_amount_minor,
            'currency_code' => $order->currency_code,
        ]);
    }

    public function addNote(Request $request, string $orderNumber): JsonResponse
    {
        $data = $request->validate([
            'note' => ['required', 'string', 'max:2000'],
        ]);

        $order = Order::query()->where('order_number', $orderNumber)->firstOrFail();
        $note = OrderNote::query()->create([
            'order_id' => $order->id,
            'author_id' => $request->user()?->id,
            'note' => $data['note'],
        ]);

        app(AuditLogger::class)->record(
            'order.note.added',
            $order,
            null,
            ['note_id' => $note->id],
            $request->user(),
            $request->ip(),
        );

        return ApiResponse::data($note->load('author:id,name'), 201);
    }

    public function cancel(Request $request, string $orderNumber): JsonResponse
    {
        $data = $request->validate(['reason' => ['nullable', 'string', 'max:128']]);
        $order = Order::query()->where('order_number', $orderNumber)->firstOrFail();
        $order = $this->orders->cancel($order, $request->user(), $data['reason'] ?? 'admin_cancel');

        return ApiResponse::data(new OrderResource($order));
    }

    public function updatePaymentStatus(Request $request, string $orderNumber): JsonResponse
    {
        abort_unless(
            $request->user()?->hasPermission('finance.manage'),
            403,
            'finance.manage permission is required to override payment status.',
        );

        $data = $request->validate([
            'payment_status' => ['required', 'in:pending,authorized,paid,failed,refunded,partially_refunded'],
            'note' => ['nullable', 'string'],
        ]);

        $order = Order::query()->where('order_number', $orderNumber)->firstOrFail();
        $order = $this->orders->markPaymentStatus(
            $order,
            PaymentStatus::from($data['payment_status']),
            $request->user(),
            $data['note'] ?? 'Admin payment update — not frontend redirect',
        );

        return ApiResponse::data(new OrderResource($order));
    }
}
