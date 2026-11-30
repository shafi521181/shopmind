<?php

namespace App\Services\Commerce;

use App\Enums\FulfillmentStatus;
use App\Enums\OrderStatus;
use App\Enums\ShippingStatus;
use App\Exceptions\DomainException;
use App\Models\FulfillmentAllocation;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PickTask;
use App\Models\PickTaskLine;
use App\Models\Shipment;
use App\Models\ShipmentItem;
use App\Models\ShipmentPackage;
use App\Models\TrackingEvent;
use App\Models\User;
use App\Services\Inventory\ReservationService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class FulfillmentService
{
    public function __construct(
        private readonly ReservationService $reservations,
        private readonly OrderTimelineService $timeline,
    ) {}

    public function confirm(Order $order, User $actor): Order
    {
        return DB::transaction(function () use ($order, $actor) {
            $locked = Order::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();

            if ($locked->status === OrderStatus::Cancelled) {
                throw new DomainException('A cancelled order cannot be confirmed.', 422, 'invalid_order_state');
            }
            if (in_array($locked->status, [OrderStatus::Delivered, OrderStatus::Returned], true)) {
                throw new DomainException('Order cannot be confirmed.', 422, 'invalid_order_state');
            }
            if ($locked->confirmed_at !== null) {
                return $locked->fresh(['items', 'statusHistories']);
            }

            $address = $locked->shipping_address_snapshot ?? [];
            foreach (['name', 'phone', 'line1', 'division'] as $key) {
                if (blank($address[$key] ?? null)) {
                    throw new DomainException('A complete shipping address is required.', 422, 'address_required');
                }
            }
            if (blank($locked->shipping_method_code)) {
                throw new DomainException('A shipping method is required.', 422, 'shipping_method_required');
            }

            $locked->load('items.reservation');
            foreach ($locked->items as $item) {
                if ((int) $item->quantity - (int) $item->quantity_cancelled < 1) {
                    continue;
                }
                $reservation = $item->reservation;
                if (! $reservation || ! $reservation->isActive() || (int) $reservation->quantity < (int) $item->quantity) {
                    throw new DomainException('Each line needs an active reservation for its quantity.', 422, 'reservation_required');
                }
            }

            $locked->confirmed_at = now();
            $locked->confirmed_by = $actor->id;
            $locked->save();
            $this->timeline->record(
                $locked,
                'confirmed_at',
                null,
                $locked->confirmed_at->toIso8601String(),
                $actor,
                'Order confirmed',
            );

            return $locked->fresh(['items', 'statusHistories']);
        });
    }

    /**
     * Allocate open order lines to the warehouse already holding their reservations.
     *
     * @param  list<array{order_item_id: int, quantity: int}>|null  $lines
     */
    public function allocate(Order $order, ?array $lines = null, ?User $actor = null): Order
    {
        return DB::transaction(function () use ($order, $lines, $actor) {
            $locked = Order::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();
            if (in_array($locked->status, [OrderStatus::Cancelled, OrderStatus::Delivered, OrderStatus::Returned], true)) {
                throw new DomainException("Cannot allocate a {$locked->status->value} order.", 422, 'invalid_order_state');
            }
            if ($locked->confirmed_at === null) {
                throw new DomainException('Confirm the order before allocation.', 422, 'order_not_confirmed');
            }
            if (! $locked->warehouse_id) {
                throw new DomainException('Order has no warehouse.', 422, 'warehouse_required');
            }

            $locked->load('items');
            $targets = $lines ?? $locked->items->map(fn (OrderItem $i) => [
                'order_item_id' => $i->id,
                'quantity' => $i->quantityOpenToAllocate(),
            ])->all();

            $created = 0;
            foreach ($targets as $row) {
                if ((int) $row['quantity'] < 1) {
                    continue;
                }
                /** @var OrderItem $item */
                $item = OrderItem::query()->whereKey($row['order_item_id'])->where('order_id', $locked->id)->lockForUpdate()->firstOrFail();
                $item->load('reservation');
                $open = $item->quantityOpenToAllocate();
                $qty = (int) $row['quantity'];
                if ($qty < 1) {
                    continue;
                }
                if ($qty !== $open) {
                    throw new DomainException(
                        'Partial allocation is not supported. Allocate the full open quantity.',
                        422,
                        'partial_fulfillment_unsupported',
                    );
                }
                $reservation = $item->reservation;
                if (! $reservation || ! $reservation->isActive()) {
                    throw new DomainException('Active inventory reservation is required.', 422, 'reservation_required');
                }
                if ((int) $reservation->quantity < (int) $item->quantity_allocated + $qty) {
                    throw new DomainException('Reserved quantity does not cover this line.', 422, 'insufficient_stock');
                }

                FulfillmentAllocation::query()->create([
                    'order_id' => $locked->id,
                    'order_item_id' => $item->id,
                    'warehouse_id' => $locked->warehouse_id,
                    'product_variant_id' => $item->product_variant_id,
                    'inventory_reservation_id' => $item->inventory_reservation_id,
                    'quantity' => $qty,
                    'status' => 'allocated',
                ]);

                $item->quantity_allocated += $qty;
                $item->save();
                $created++;
            }

            if ($created === 0) {
                throw new DomainException('Nothing left to allocate.', 422, 'nothing_to_allocate');
            }

            $from = $locked->fulfillment_status->value;
            if ($locked->status === OrderStatus::Placed || $locked->status === OrderStatus::Paid) {
                $fromOrder = $locked->status->value;
                $locked->status = OrderStatus::Fulfilling;
                $this->timeline->record($locked, 'status', $fromOrder, OrderStatus::Fulfilling->value, $actor);
            }
            $locked->fulfillment_status = $this->deriveFulfillmentStatus($locked->fresh('items'));
            $locked->save();
            $this->timeline->record($locked, 'fulfillment_status', $from, $locked->fulfillment_status->value, $actor, 'Allocation created');

            return $locked->fresh(['items.reservation', 'allocations', 'statusHistories']);
        });
    }

    public function createPickTask(Order $order, ?User $actor = null): PickTask
    {
        return DB::transaction(function () use ($order, $actor) {
            $locked = Order::query()->whereKey($order->id)->lockForUpdate()->with('items')->firstOrFail();
            $allocations = FulfillmentAllocation::query()
                ->where('order_id', $locked->id)
                ->where('status', 'allocated')
                ->get();

            if ($allocations->isEmpty()) {
                throw new DomainException('No allocations available for picking.', 422, 'no_allocations');
            }

            if (PickTask::query()->where('order_id', $locked->id)->whereIn('status', ['open', 'in_progress'])->exists()) {
                throw new DomainException('An open pick task already exists for this order.', 422, 'duplicate_pick_task');
            }

            $task = PickTask::query()->create([
                'task_number' => 'PICK-'.strtoupper(Str::random(10)),
                'order_id' => $locked->id,
                'warehouse_id' => $locked->warehouse_id,
                'status' => 'open',
                'assigned_to' => $actor?->id,
            ]);

            foreach ($allocations as $allocation) {
                $allocation->loadMissing('orderItem.reservation.balance');
                PickTaskLine::query()->create([
                    'pick_task_id' => $task->id,
                    'order_item_id' => $allocation->order_item_id,
                    'product_variant_id' => $allocation->product_variant_id,
                    'warehouse_bin_id' => $allocation->orderItem?->reservation?->balance?->warehouse_bin_id,
                    'quantity_requested' => $allocation->quantity,
                    'quantity_picked' => 0,
                    'status' => 'open',
                ]);
            }

            return $task->load('lines');
        });
    }

    public function startPick(PickTask $task, ?User $actor = null): PickTask
    {
        return DB::transaction(function () use ($task, $actor) {
            $locked = PickTask::query()->whereKey($task->id)->lockForUpdate()->firstOrFail();
            if ($locked->status === 'in_progress') {
                return $locked->load('lines');
            }
            if ($locked->status !== 'open') {
                throw new DomainException('Pick task cannot be started.', 422, 'invalid_pick_state');
            }

            $locked->status = 'in_progress';
            $locked->started_at = now();
            $locked->assigned_to = $locked->assigned_to ?? $actor?->id;
            $locked->save();

            return $locked->fresh('lines');
        });
    }

    /**
     * @param  list<array{pick_task_line_id: int, quantity_picked: int}>  $picks
     */
    public function completePick(PickTask $task, array $picks, ?User $actor = null): PickTask
    {
        return DB::transaction(function () use ($task, $picks, $actor) {
            $locked = PickTask::query()->whereKey($task->id)->lockForUpdate()->firstOrFail();
            if (! in_array($locked->status, ['open', 'in_progress'], true)) {
                throw new DomainException('Pick task cannot be completed.', 422, 'invalid_pick_state');
            }

            $locked->load('lines');
            $byId = collect($picks)->keyBy(fn ($row) => (int) $row['pick_task_line_id']);
            foreach ($locked->lines as $line) {
                $row = $byId->get($line->id);
                $picked = $row === null ? -1 : (int) $row['quantity_picked'];
                if ($picked !== (int) $line->quantity_requested) {
                    throw new DomainException(
                        'Partial picking is not supported. Pick the full allocated quantity.',
                        422,
                        $picked < 0 || $picked > (int) $line->quantity_requested ? 'invalid_quantity' : 'partial_fulfillment_unsupported',
                    );
                }
            }

            $locked->status = 'in_progress';
            $locked->started_at = $locked->started_at ?? now();
            $locked->save();

            $hasShort = false;
            foreach ($picks as $row) {
                $line = PickTaskLine::query()->whereKey($row['pick_task_line_id'])->where('pick_task_id', $locked->id)->lockForUpdate()->firstOrFail();
                $picked = (int) $row['quantity_picked'];
                if ($picked < 0 || $picked > $line->quantity_requested) {
                    throw new DomainException('Invalid picked quantity.', 422, 'invalid_quantity');
                }
                $line->quantity_picked = $picked;
                $line->status = $picked === 0 ? 'short' : ($picked < $line->quantity_requested ? 'short' : 'picked');
                if ($line->status === 'short') {
                    $hasShort = true;
                }
                $line->save();
            }

            $locked->status = $hasShort ? 'exception' : 'completed';
            $locked->completed_at = now();
            $locked->save();

            return $locked->fresh('lines');
        });
    }

    /**
     * Pack picked quantities into a shipment with packages.
     *
     * @param  array{
     *     pick_task_id: int,
     *     carrier_code?: string|null,
     *     packages: list<array{package_code: string, weight_grams?: int|null, items: list<array{order_item_id: int, quantity: int}>}>
     * }  $data
     */
    public function pack(Order $order, array $data, ?User $actor = null): Shipment
    {
        return DB::transaction(function () use ($order, $data, $actor) {
            $locked = Order::query()->whereKey($order->id)->lockForUpdate()->firstOrFail();
            $task = PickTask::query()->whereKey($data['pick_task_id'])->where('order_id', $locked->id)->firstOrFail();
            if (! in_array($task->status, ['completed', 'exception'], true)) {
                throw new DomainException('Pick task must be completed before packing.', 422, 'pick_incomplete');
            }

            $shipment = Shipment::query()->create([
                'shipment_number' => 'SHP-'.strtoupper(Str::random(10)),
                'order_id' => $locked->id,
                'warehouse_id' => $locked->warehouse_id,
                'pick_task_id' => $task->id,
                'status' => 'packed',
                'carrier_code' => $data['carrier_code'] ?? null,
                'packed_at' => now(),
            ]);

            foreach ($data['packages'] as $pkgData) {
                $package = ShipmentPackage::query()->create([
                    'shipment_id' => $shipment->id,
                    'package_code' => $pkgData['package_code'],
                    'weight_grams' => $pkgData['weight_grams'] ?? null,
                ]);

                foreach ($pkgData['items'] as $itemRow) {
                    $orderItem = OrderItem::query()->whereKey($itemRow['order_item_id'])->where('order_id', $locked->id)->lockForUpdate()->firstOrFail();
                    $qty = (int) $itemRow['quantity'];
                    $picked = (int) PickTaskLine::query()
                        ->where('pick_task_id', $task->id)
                        ->where('order_item_id', $orderItem->id)
                        ->sum('quantity_picked');
                    if ($qty < 1 || $qty > $orderItem->quantityOpenToFulfill()) {
                        throw new DomainException('Invalid pack quantity for order item.', 422, 'invalid_quantity');
                    }
                    if ($qty > $picked) {
                        throw new DomainException('Cannot pack more than the picked quantity.', 422, 'pack_exceeds_picked');
                    }
                    if ($qty !== $picked || $qty !== $orderItem->quantityOpenToFulfill()) {
                        throw new DomainException(
                            'Partial fulfillment is not supported. Pack the full picked quantity.',
                            422,
                            'partial_fulfillment_unsupported',
                        );
                    }

                    ShipmentItem::query()->create([
                        'shipment_id' => $shipment->id,
                        'shipment_package_id' => $package->id,
                        'order_item_id' => $orderItem->id,
                        'quantity' => $qty,
                    ]);
                }
            }

            TrackingEvent::query()->create([
                'shipment_id' => $shipment->id,
                'status_code' => 'packed',
                'description' => 'Shipment packed',
                'occurred_at' => now(),
            ]);

            $fromShip = $locked->shipping_status->value;
            $locked->shipping_status = ShippingStatus::Ready;
            $locked->save();
            $this->timeline->record($locked, 'shipping_status', $fromShip, ShippingStatus::Ready->value, $actor, 'Packed');

            return $shipment->load(['packages', 'items']);
        });
    }

    /**
     * Dispatch handoff — consumes reservations and decrements on-hand via convert.
     *
     * @param  list<array{order_item_id: int, quantity: int}>|null  $partial
     */
    public function dispatch(Shipment $shipment, ?array $partial = null, ?User $actor = null, ?string $trackingNumber = null): Shipment
    {
        return DB::transaction(function () use ($shipment, $partial, $actor, $trackingNumber) {
            $locked = Shipment::query()->whereKey($shipment->id)->lockForUpdate()->firstOrFail();
            if (! in_array($locked->status, ['packed', 'pending'], true)) {
                if ($locked->status === 'shipped') {
                    return $locked->load(['packages', 'items', 'trackingEvents']);
                }
                throw new DomainException('Shipment cannot be dispatched.', 422, 'invalid_shipment_state');
            }

            $order = Order::query()->whereKey($locked->order_id)->lockForUpdate()->firstOrFail();
            if (filled($trackingNumber)) {
                $locked->tracking_number = $trackingNumber;
                $locked->save();
            }
            $locked->load('items');

            $items = $partial ?? $locked->items->map(fn (ShipmentItem $i) => [
                'order_item_id' => $i->order_item_id,
                'quantity' => $i->quantity,
            ])->all();

            foreach ($items as $row) {
                $orderItem = OrderItem::query()->whereKey($row['order_item_id'])->where('order_id', $order->id)->lockForUpdate()->firstOrFail();
                $qty = (int) $row['quantity'];
                if ($qty < 1) {
                    continue;
                }

                $remainingAfter = $orderItem->quantity - $orderItem->quantity_shipped - $qty - $orderItem->quantity_cancelled;
                if ($remainingAfter > 0) {
                    throw new DomainException('Partial shipment is not supported.', 422, 'partial_fulfillment_unsupported');
                }
                $reservation = $orderItem->reservation()->first();
                if (! $reservation || ! $reservation->isActive()) {
                    throw new DomainException('Active reservation required before dispatch.', 422, 'reservation_required');
                }
                $this->reservations->convertToFulfillment(
                    $reservation,
                    $actor,
                    'dispatch-'.$locked->id.'-'.$orderItem->id,
                );

                $orderItem->quantity_shipped += $qty;
                $orderItem->save();

                FulfillmentAllocation::query()
                    ->where('order_item_id', $orderItem->id)
                    ->where('status', 'allocated')
                    ->update(['status' => 'fulfilled']);
            }

            $locked->status = 'shipped';
            $locked->dispatched_at = now();
            $locked->shipped_at = now();
            $locked->save();

            TrackingEvent::query()->create([
                'shipment_id' => $locked->id,
                'status_code' => 'dispatched',
                'description' => 'Handed off to carrier',
                'occurred_at' => now(),
            ]);

            $order->refresh()->load('items');
            $fromF = $order->fulfillment_status->value;
            $fromS = $order->shipping_status->value;
            $order->fulfillment_status = $this->deriveFulfillmentStatus($order);
            $order->shipping_status = ShippingStatus::Shipped;
            if ($order->fulfillment_status === FulfillmentStatus::Fulfilled) {
                $fromO = $order->status->value;
                $order->status = OrderStatus::Shipped;
                $this->timeline->record($order, 'status', $fromO, OrderStatus::Shipped->value, $actor);
            }
            $order->save();

            $this->timeline->record($order, 'fulfillment_status', $fromF, $order->fulfillment_status->value, $actor);
            $this->timeline->record($order, 'shipping_status', $fromS, ShippingStatus::Shipped->value, $actor);

            return $locked->fresh(['packages', 'items', 'trackingEvents']);
        });
    }

    public function recordException(Shipment $shipment, string $code, ?string $note = null, ?User $actor = null): Shipment
    {
        return DB::transaction(function () use ($shipment, $code, $note, $actor) {
            $locked = Shipment::query()->whereKey($shipment->id)->lockForUpdate()->firstOrFail();
            $locked->status = 'failed';
            $locked->exception_code = $code;
            $locked->exception_note = $note;
            $locked->save();

            TrackingEvent::query()->create([
                'shipment_id' => $locked->id,
                'status_code' => 'exception',
                'description' => $note ?? $code,
                'occurred_at' => now(),
            ]);

            $order = $locked->order;
            $from = $order->shipping_status->value;
            $order->shipping_status = ShippingStatus::Failed;
            $order->save();
            $this->timeline->record($order, 'shipping_status', $from, ShippingStatus::Failed->value, $actor, $note);

            return $locked->fresh('trackingEvents');
        });
    }

    public function confirmDelivery(Shipment $shipment, ?User $actor = null, ?string $note = null): Shipment
    {
        return DB::transaction(function () use ($shipment, $actor, $note) {
            $locked = Shipment::query()->whereKey($shipment->id)->lockForUpdate()->firstOrFail();
            if (! in_array($locked->status, ['shipped', 'in_transit', 'delivered'], true)) {
                throw new DomainException('Shipment must be dispatched before delivery confirmation.', 422, 'invalid_shipment_state');
            }

            if ($locked->status !== 'delivered') {
                $locked->status = 'delivered';
                $locked->delivered_at = now();
                $locked->save();

                TrackingEvent::query()->create([
                    'shipment_id' => $locked->id,
                    'status_code' => 'delivered',
                    'description' => $note ?: 'Delivered to recipient',
                    'occurred_at' => now(),
                ]);
            }

            $order = Order::query()->whereKey($locked->order_id)->lockForUpdate()->firstOrFail();
            $fromS = $order->shipping_status->value;
            $order->shipping_status = ShippingStatus::Delivered;
            if ($order->fulfillment_status === FulfillmentStatus::Fulfilled && $order->status !== OrderStatus::Delivered) {
                $fromO = $order->status->value;
                $order->status = OrderStatus::Delivered;
                $this->timeline->record($order, 'status', $fromO, OrderStatus::Delivered->value, $actor, $note ?: 'Delivery confirmed');
            }
            $order->save();
            if ($fromS !== ShippingStatus::Delivered->value) {
                $this->timeline->record($order, 'shipping_status', $fromS, ShippingStatus::Delivered->value, $actor, $note);
            }

            return $locked->fresh(['packages', 'items', 'trackingEvents']);
        });
    }

    /**
     * Reverse an undelivered shipment exception — release unshipped allocations.
     */
    public function reverseAllocation(FulfillmentAllocation $allocation, ?User $actor = null): FulfillmentAllocation
    {
        return DB::transaction(function () use ($allocation, $actor) {
            $locked = FulfillmentAllocation::query()->whereKey($allocation->id)->lockForUpdate()->firstOrFail();
            if ($locked->status !== 'allocated') {
                return $locked;
            }

            if ($locked->reservation && $locked->reservation->isActive()) {
                $this->reservations->release($locked->reservation, $actor, 'alloc-reverse-'.$locked->id);
            }

            $locked->status = 'released';
            $locked->save();

            $item = OrderItem::query()->whereKey($locked->order_item_id)->lockForUpdate()->first();
            if ($item) {
                $item->quantity_allocated = max(0, $item->quantity_allocated - $locked->quantity);
                $item->save();
            }

            return $locked;
        });
    }

    private function deriveFulfillmentStatus(Order $order): FulfillmentStatus
    {
        $order->loadMissing('items');
        $total = $order->items->sum(fn (OrderItem $i) => $i->quantity - $i->quantity_cancelled);
        $shipped = $order->items->sum('quantity_shipped');

        if ($total <= 0) {
            return FulfillmentStatus::Cancelled;
        }
        if ($shipped <= 0) {
            return FulfillmentStatus::Unfulfilled;
        }
        if ($shipped >= $total) {
            return FulfillmentStatus::Fulfilled;
        }

        return FulfillmentStatus::Partial;
    }
}
