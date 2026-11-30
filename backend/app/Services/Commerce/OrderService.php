<?php

namespace App\Services\Commerce;

use App\Enums\FulfillmentStatus;
use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\ShippingStatus;
use App\Exceptions\DomainException;
use App\Models\Order;
use App\Models\User;
use App\Services\Inventory\ReservationService;
use App\Services\Loyalty\OrderLoyaltyService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class OrderService
{
    public function __construct(
        private readonly ReservationService $reservations,
        private readonly OrderTimelineService $timeline,
        private readonly OrderLoyaltyService $orderLoyalty,
    ) {}

    public function listForCustomer(User $user, int $perPage = 10): LengthAwarePaginator
    {
        return Order::query()
            ->where('user_id', $user->id)
            ->select([
                'id',
                'order_number',
                'user_id',
                'status',
                'payment_status',
                'fulfillment_status',
                'shipping_status',
                'currency_code',
                'total_amount_minor',
                'payment_method_code',
                'placed_at',
            ])
            ->with([
                'items:id,order_id,product_variant_id,sku,name_snapshot,quantity',
                'items.variant:id,product_id,name',
                'items.variant.product:id,name',
                'items.variant.product.media',
            ])
            ->orderByDesc('placed_at')
            ->orderByDesc('id')
            ->paginate($perPage);
    }

    /**
     * @return array{total: int, pending: int, delivered: int}
     */
    public function summaryForCustomer(User $user): array
    {
        $base = Order::query()->where('user_id', $user->id);

        return [
            'total' => (clone $base)->count(),
            'pending' => (clone $base)->whereIn('status', ['placed', 'paid', 'fulfilling', 'shipped'])->count(),
            'delivered' => (clone $base)->where('status', 'delivered')->count(),
        ];
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    public function listForAdmin(array $filters = []): LengthAwarePaginator
    {
        $query = Order::query()
            ->with(['user:id,name,email', 'warehouse:id,name,code'])
            ->withCount('items');

        $this->applyAdminQueue($query, (string) ($filters['queue'] ?? ''));

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }
        if (! empty($filters['payment_status'])) {
            $query->where('payment_status', $filters['payment_status']);
        }
        if (! empty($filters['fulfillment_status'])) {
            $query->where('fulfillment_status', $filters['fulfillment_status']);
        }
        if (! empty($filters['q'])) {
            $q = (string) $filters['q'];
            $query->where(function ($builder) use ($q) {
                $builder->where('order_number', 'like', "%{$q}%")
                    ->orWhere('guest_email', 'like', "%{$q}%")
                    ->orWhereHas('user', function ($user) use ($q) {
                        $user->where('name', 'like', "%{$q}%")
                            ->orWhere('email', 'like', "%{$q}%");
                    });
            });
        }
        if (! empty($filters['placed_from'])) {
            $query->whereDate('placed_at', '>=', $filters['placed_from']);
        }
        if (! empty($filters['placed_to'])) {
            $query->whereDate('placed_at', '<=', $filters['placed_to']);
        }

        $sort = (string) ($filters['sort'] ?? 'placed_at');
        $dir = strtolower((string) ($filters['dir'] ?? 'desc')) === 'asc' ? 'asc' : 'desc';
        $allowed = [
            'placed_at' => 'placed_at',
            'created_at' => 'created_at',
            'updated_at' => 'updated_at',
            'total' => 'total_amount_minor',
            'status' => 'status',
            'order_number' => 'order_number',
        ];
        $column = $allowed[$sort] ?? 'placed_at';
        $query->orderBy($column, $dir)->orderByDesc('id');

        $perPage = min(max((int) ($filters['per_page'] ?? 25), 1), 100);
        $page = max((int) ($filters['page'] ?? 1), 1);

        return $query->paginate($perPage, ['*'], 'page', $page);
    }

    private function applyAdminQueue(\Illuminate\Database\Eloquent\Builder $query, string $queue): void
    {
        match ($queue) {
            'placed' => $query->where('status', 'placed')->whereNull('confirmed_at'),
            'confirmed' => $query->whereNotNull('confirmed_at')->whereIn('status', ['placed', 'paid']),
            'picking' => $query->where('status', 'fulfilling')
                ->where('shipping_status', 'pending')
                ->whereHas('allocations', fn ($allocation) => $allocation->where('status', 'allocated'))
                ->whereDoesntHave('pickTasks', fn ($task) => $task->whereIn('status', ['completed', 'exception'])),
            'packing' => $query->where('shipping_status', 'pending')
                ->whereHas('pickTasks', fn ($task) => $task->where('status', 'completed')),
            'ready' => $query->where('shipping_status', 'ready'),
            'shipped' => $query->where('status', 'shipped'),
            'delivered' => $query->where('status', 'delivered'),
            'cancelled' => $query->where('status', 'cancelled'),
            'returned' => $query->where('status', 'returned'),
            default => null,
        };
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return array{total: int, placed: int, delivered: int, cancelled: int}
     */
    public function adminSummary(array $filters = []): array
    {
        $base = Order::query();
        if (! empty($filters['placed_from'])) {
            $base->whereDate('placed_at', '>=', $filters['placed_from']);
        }
        if (! empty($filters['placed_to'])) {
            $base->whereDate('placed_at', '<=', $filters['placed_to']);
        }

        return [
            'total' => (clone $base)->count(),
            'placed' => (clone $base)->where('status', 'placed')->count(),
            'delivered' => (clone $base)->where('status', 'delivered')->count(),
            'cancelled' => (clone $base)->where('status', 'cancelled')->count(),
        ];
    }

    public function findOwned(string $orderNumber, ?User $user): Order
    {
        $order = Order::query()->where('order_number', $orderNumber)->with([
            'items.variant.product:id,name',
            'statusHistories',
            'shipments.trackingEvents',
            'paymentAttempts',
        ])->firstOrFail();

        if (! $user || ! $user->isCustomer() || (int) $order->user_id !== (int) $user->id) {
            throw new DomainException('Order not found.', 404, 'not_found');
        }

        return $order;
    }

    public function cancel(Order $order, ?User $actor = null, ?string $reason = null): Order
    {
        if (! $order->isCancellable()) {
            throw new DomainException('Order is not eligible for cancellation.', 422, 'cancellation_ineligible');
        }

        return DB::transaction(function () use ($order, $actor, $reason) {
            $locked = Order::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();
            if (! $locked->isCancellable()) {
                throw new DomainException('Order is not eligible for cancellation.', 422, 'cancellation_ineligible');
            }

            $locked->load('items.reservation');
            foreach ($locked->items as $item) {
                if ($item->reservation && $item->reservation->isActive()) {
                    $this->reservations->release($item->reservation, $actor, 'cancel-order-'.$locked->id.'-'.$item->id);
                }
                $item->quantity_cancelled = $item->quantity;
                $item->save();
            }

            $fromStatus = $locked->status->value;
            $fromFulfillment = $locked->fulfillment_status->value;

            $locked->status = OrderStatus::Cancelled;
            $locked->fulfillment_status = FulfillmentStatus::Cancelled;
            $locked->shipping_status = ShippingStatus::Failed;
            $locked->cancelled_at = now();
            $locked->cancellation_reason = $reason;
            $locked->save();

            $this->timeline->record($locked, 'status', $fromStatus, OrderStatus::Cancelled->value, $actor, $reason);
            $this->timeline->record($locked, 'fulfillment_status', $fromFulfillment, FulfillmentStatus::Cancelled->value, $actor);

            $this->orderLoyalty->onOrderCancelledUnpaid($locked->fresh());

            return $locked->fresh(['items', 'statusHistories']);
        });
    }

    /**
     * Restricted admin payment-status ops note.
     * Online paid/authorized require provider confirmation (IPN/execute/query/reconcile).
     * COD paid requires CodService collection. Refunds require RefundService.
     */
    public function markPaymentStatus(Order $order, PaymentStatus $status, User $actor, ?string $note = null): Order
    {
        return DB::transaction(function () use ($order, $status, $actor, $note) {
            $locked = Order::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();
            $method = strtolower((string) $locked->payment_method_code);
            $isOnline = in_array($method, ['sslcommerz', 'bkash', 'sandbox'], true)
                || ($method !== '' && $method !== 'cod');

            if ($locked->status === OrderStatus::Cancelled && $status === PaymentStatus::Paid) {
                throw new DomainException('Cannot mark a cancelled order as paid.', 422, 'invalid_payment_transition');
            }

            if ($status === PaymentStatus::Paid && $method === 'cod') {
                throw new DomainException(
                    'COD is marked paid only after a recorded collection.',
                    422,
                    'cod_collection_required',
                );
            }

            // PAY-FINAL: never mark online payments paid/authorized from Admin alone.
            if ($isOnline && in_array($status, [PaymentStatus::Paid, PaymentStatus::Authorized], true)) {
                throw new DomainException(
                    'Online payments can only become paid after verified provider confirmation (IPN, execute/query, or staff reconcile). Manual override is not allowed.',
                    422,
                    'online_provider_confirmation_required',
                );
            }

            if (in_array($status, [PaymentStatus::Refunded, PaymentStatus::PartiallyRefunded], true)) {
                throw new DomainException(
                    'Refund payment status must be applied through the refund service, not a manual override.',
                    422,
                    'refund_service_required',
                );
            }

            // Idempotent no-op for duplicate updates to the same status.
            if ($locked->payment_status === $status) {
                return $locked->fresh(['statusHistories', 'paymentAttempts']);
            }

            // Online ops may only force non-capture states (pending/failed).
            if ($isOnline && ! in_array($status, [PaymentStatus::Pending, PaymentStatus::Failed], true)) {
                throw new DomainException(
                    'Only pending or failed overrides are allowed for online payment methods.',
                    422,
                    'invalid_payment_transition',
                );
            }

            $from = $locked->payment_status->value;
            $locked->payment_status = $status;
            $locked->save();
            $this->timeline->record($locked, 'payment_status', $from, $status->value, $actor, $note);

            return $locked->fresh(['statusHistories', 'paymentAttempts']);
        });
    }
}
