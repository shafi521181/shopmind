<?php

namespace App\Services\Returns;

use App\Enums\FulfillmentStatus;
use App\Enums\InventoryClassification;
use App\Exceptions\DomainException;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\ProductReturn;
use App\Models\ReturnInspection;
use App\Models\ReturnItem;
use App\Models\User;
use App\Services\Inventory\AdjustmentService;
use App\Services\Notifications\CustomerNotifier;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ReturnService
{
    public function __construct(
        private readonly AdjustmentService $adjustments,
        private readonly CustomerNotifier $notifier,
    ) {}

    /**
     * @param  list<array{order_item_id: int, quantity: int}>  $items
     */
    public function request(Order $order, array $items, ?User $user, ?string $reasonCode = null, ?string $note = null): ProductReturn
    {
        $this->assertEligible($order);

        return DB::transaction(function () use ($order, $items, $user, $reasonCode, $note) {
            $return = ProductReturn::query()->create([
                'return_number' => 'RET-'.strtoupper(Str::random(10)),
                'order_id' => $order->id,
                'user_id' => $user?->id ?? $order->user_id,
                'status' => 'requested',
                'reason_code' => $reasonCode,
                'customer_note' => $note,
                'requested_at' => now(),
            ]);

            foreach ($items as $row) {
                $orderItem = OrderItem::query()->whereKey($row['order_item_id'])->where('order_id', $order->id)->firstOrFail();
                $qty = (int) $row['quantity'];
                $alreadyRequested = (int) ReturnItem::query()
                    ->where('order_item_id', $orderItem->id)
                    ->whereHas('productReturn', fn ($query) => $query->whereNotIn('status', ['rejected', 'cancelled']))
                    ->sum('quantity');
                $returnable = max(0, (int) $orderItem->quantity_shipped - (int) $orderItem->quantity_cancelled - $alreadyRequested);
                if ($qty < 1 || $qty > $returnable) {
                    throw new DomainException('Invalid return quantity for order item.', 422, 'invalid_return_qty');
                }

                ReturnItem::query()->create([
                    'return_id' => $return->id,
                    'order_item_id' => $orderItem->id,
                    'quantity' => $qty,
                ]);
            }

            $this->notifier->notify(
                'return.requested',
                $user ?? $order->user,
                $order->guest_email ?? $order->user?->email,
                ProductReturn::class,
                $return->id,
                ['return_number' => $return->return_number, 'order_number' => $order->order_number],
            );

            return $return->load('items');
        });
    }

    public function authorize(ProductReturn $return, User $actor): ProductReturn
    {
        if ($return->status !== 'requested') {
            throw new DomainException('Return is not awaiting authorization.', 422, 'invalid_return_state');
        }

        $return->status = 'approved';
        $return->authorized_at = now();
        $return->authorized_by = $actor->id;
        $return->save();

        $this->notifier->notify(
            'return.authorized',
            $return->user,
            $return->order?->guest_email ?? $return->user?->email,
            ProductReturn::class,
            $return->id,
            ['return_number' => $return->return_number],
        );

        return $return->fresh('items');
    }

    public function markReceived(ProductReturn $return, User $actor): ProductReturn
    {
        if (! in_array($return->status, ['approved', 'requested'], true)) {
            throw new DomainException('Return cannot be marked received.', 422, 'invalid_return_state');
        }

        $return->status = 'received';
        $return->received_at = now();
        $return->save();

        return $return->fresh();
    }

    /**
     * @param  list<array{return_item_id?: int|null, result: string, notes?: string|null}>  $inspections
     */
    public function inspect(ProductReturn $return, array $inspections, User $actor): ProductReturn
    {
        if (! in_array($return->status, ['received', 'approved'], true)) {
            throw new DomainException('Return must be received before inspection.', 422, 'invalid_return_state');
        }

        return DB::transaction(function () use ($return, $inspections, $actor) {
            foreach ($inspections as $row) {
                ReturnInspection::query()->create([
                    'return_id' => $return->id,
                    'return_item_id' => $row['return_item_id'] ?? null,
                    'result' => $row['result'],
                    'notes' => $row['notes'] ?? null,
                    'inspected_by' => $actor->id,
                    'inspected_at' => now(),
                ]);
            }

            $return->status = 'inspected';
            $return->save();

            return $return->fresh(['items', 'inspections']);
        });
    }

    public function decideRestock(ProductReturn $return, string $decision, User $actor): ProductReturn
    {
        if (! in_array($decision, ['restock', 'dispose'], true)) {
            throw new DomainException('Restock decision must be restock or dispose.', 422, 'invalid_restock_decision');
        }
        if ($return->status !== 'inspected') {
            throw new DomainException('Inspect return before restock decision.', 422, 'invalid_return_state');
        }

        // Terminal once set — prevents dispose-after-restock flip and double-request noise.
        // Stock posting remains protected by adjustment idempotency keys.
        if ($return->restock_decision !== null) {
            if ($return->restock_decision !== $decision) {
                throw new DomainException(
                    'Restock decision is already recorded and cannot be changed.',
                    422,
                    'restock_decision_locked',
                );
            }

            return $return->fresh(['items', 'inspections']);
        }

        return DB::transaction(function () use ($return, $decision, $actor) {
            /** @var ProductReturn $locked */
            $locked = ProductReturn::query()->whereKey($return->id)->lockForUpdate()->firstOrFail();
            if ($locked->restock_decision !== null) {
                if ($locked->restock_decision !== $decision) {
                    throw new DomainException(
                        'Restock decision is already recorded and cannot be changed.',
                        422,
                        'restock_decision_locked',
                    );
                }

                return $locked->fresh(['items', 'inspections']);
            }

            $locked->load('items.orderItem', 'order');
            $order = $locked->order;

            if ($decision === 'restock' && $order?->warehouse_id) {
                foreach ($locked->items as $item) {
                    $this->adjustments->request([
                        'warehouse_id' => $order->warehouse_id,
                        'product_variant_id' => $item->orderItem->product_variant_id,
                        'quantity_delta' => $item->quantity,
                        'classification' => InventoryClassification::OnHand->value,
                        'reason_code' => 'return_restock',
                        'notes' => 'Return '.$locked->return_number,
                        'idempotency_key' => 'return-restock-'.$locked->id.'-'.$item->id,
                    ], $actor);
                }
            }

            // Dispose = no on-hand restore; restock posts via adjustment request above.
            $locked->restock_decision = $decision;
            $locked->save();

            return $locked->fresh(['items', 'inspections']);
        });
    }

    public function approveRefund(ProductReturn $return, User $actor): ProductReturn
    {
        if (! in_array($return->status, ['inspected', 'received'], true) && $return->restock_decision === null) {
            // allow after inspect/restock decision
        }
        if ($return->status === 'requested') {
            throw new DomainException('Authorize and inspect return before refund approval.', 422, 'invalid_return_state');
        }

        $return->refund_approved = true;
        $return->refund_approved_by = $actor->id;
        $return->refund_approved_at = now();
        $return->save();

        return $return->fresh();
    }

    private function assertEligible(Order $order): void
    {
        $window = (int) config('shopmind.commerce.returns.window_days', 7);
        if ($order->placed_at && $order->placed_at->lt(now()->subDays($window))) {
            throw new DomainException('Return window has expired.', 422, 'return_window_expired');
        }

        $allowed = config('shopmind.commerce.returns.eligible_fulfillment', ['fulfilled', 'partial']);
        $status = $order->fulfillment_status instanceof FulfillmentStatus
            ? $order->fulfillment_status->value
            : (string) $order->fulfillment_status;

        if (! in_array($status, $allowed, true)) {
            throw new DomainException('Order is not eligible for return.', 422, 'return_ineligible');
        }
    }
}
