<?php

namespace App\Services\Pos;

use App\Enums\MovementType;
use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Exceptions\DomainException;
use App\Models\Order;
use App\Models\PosReturn;
use App\Models\PosSale;
use App\Models\PosShift;
use App\Models\ProductVariant;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Services\Commerce\OrderTimelineService;
use App\Services\Inventory\BalanceService;
use App\Services\Inventory\MovementLedger;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PosReturnService
{
    public function __construct(
        private readonly BalanceService $balances,
        private readonly MovementLedger $ledger,
        private readonly AuditLogger $audit,
        private readonly OrderTimelineService $timeline,
        private readonly PosCartService $carts,
    ) {}

    /**
     * Per sold line: sold, already returned, still returnable quantity and the
     * refundable amount per unit (line share of what the customer actually paid).
     *
     * @return array{
     *   sale_id: int,
     *   total_amount_minor: int,
     *   refunded_amount_minor: int,
     *   refundable_remaining_minor: int,
     *   refund_method: string|null,
     *   lines: list<array<string, mixed>>
     * }
     */
    public function eligibility(PosSale $sale): array
    {
        $sale->loadMissing(['order.items', 'returns']);
        $returned = $this->returnedQuantities($sale);
        $order = $sale->order;

        $lines = ($order?->items ?? collect())->map(function ($item) use ($returned, $order) {
            $sold = (int) $item->quantity;
            $already = (int) ($returned[(int) $item->product_variant_id] ?? 0);

            return [
                'order_item_id' => $item->id,
                'product_variant_id' => (int) $item->product_variant_id,
                'sku' => $item->sku,
                'name' => $item->name_snapshot,
                'sold_quantity' => $sold,
                'returned_quantity' => $already,
                'returnable_quantity' => max(0, $sold - $already),
                'unit_price_amount_minor' => (int) $item->unit_price_amount_minor,
                'unit_refund_amount_minor' => $this->unitRefund($order, (int) $item->unit_price_amount_minor),
            ];
        })->values()->all();

        return [
            'sale_id' => $sale->id,
            'total_amount_minor' => (int) $sale->total_amount_minor,
            'refunded_amount_minor' => (int) $sale->refunded_amount_minor,
            'refundable_remaining_minor' => max(0, (int) $sale->total_amount_minor - (int) $sale->refunded_amount_minor),
            'refund_method' => $this->refundMethodFor($sale),
            'lines' => $lines,
        ];
    }

    /**
     * @param  array{
     *     type: string,
     *     reason?: string|null,
     *     lines: list<array{product_variant_id: int, quantity: int, exchange_variant_id?: int|null}>
     * }  $data
     */
    public function process(PosSale $sale, PosShift $shift, array $data, User $actor): PosReturn
    {
        if (! $shift->isOpen()) {
            throw new DomainException('Shift must be open to process returns.', 422, 'shift_closed');
        }

        $type = $data['type'] ?? 'return';
        if (! in_array($type, ['return', 'exchange'], true)) {
            throw new DomainException('Type must be return or exchange.', 422, 'invalid_return_type');
        }
        $reason = trim((string) ($data['reason'] ?? ''));
        if ($reason === '') {
            throw new DomainException('A return reason is required.', 422, 'return_reason_required');
        }

        return DB::transaction(function () use ($sale, $shift, $data, $actor, $type, $reason) {
            // Lock the sale so concurrent returns cannot both pass the quantity check.
            /** @var PosSale $sale */
            $sale = PosSale::query()->whereKey($sale->id)->lockForUpdate()->firstOrFail();
            if (in_array($sale->status, ['void', 'returned'], true)) {
                throw new DomainException('This sale has nothing left to return.', 422, 'sale_not_returnable');
            }
            $sale->load(['order.items', 'shift.register', 'returns']);

            $refundMethod = $this->refundMethodFor($sale);
            if ($type === 'return' && $refundMethod === null) {
                throw new DomainException(
                    'Refunds for this payment method need a verified provider refund; process it from Payments.',
                    422,
                    'refund_method_unavailable',
                );
            }

            $warehouseId = (int) ($sale->shift?->register?->warehouse_id
                ?? $this->carts->warehouseIdFor($shift));
            if (! $warehouseId) {
                throw new DomainException('Warehouse required for POS return restock.', 422, 'warehouse_missing');
            }

            $returned = $this->returnedQuantities($sale);
            $ref = 'PR-'.strtoupper(Str::random(10));
            $refund = 0;
            $normalized = [];
            $seen = [];

            foreach ($data['lines'] as $line) {
                $variantId = (int) $line['product_variant_id'];
                $qty = (int) $line['quantity'];
                if ($qty < 1) {
                    throw new DomainException('Return quantity invalid.', 422, 'invalid_quantity');
                }
                if (isset($seen[$variantId])) {
                    throw new DomainException('Each item may appear once per return.', 422, 'duplicate_return_line');
                }
                $seen[$variantId] = true;

                $orderItem = $sale->order?->items->firstWhere('product_variant_id', $variantId);
                if (! $orderItem) {
                    throw new DomainException('Item was not part of this sale.', 422, 'return_item_not_in_sale');
                }
                $remaining = (int) $orderItem->quantity - (int) ($returned[$variantId] ?? 0);
                if ($qty > $remaining) {
                    throw new DomainException(
                        "Only {$remaining} unit(s) of {$orderItem->sku} can still be returned.",
                        422,
                        'return_qty_exceeded',
                    );
                }

                $lineRefund = $this->unitRefund($sale->order, (int) $orderItem->unit_price_amount_minor) * $qty;

                $balance = $this->balances->lockOrCreate($warehouseId, $variantId, null);
                $balance->on_hand += $qty;
                $balance->save();
                $this->ledger->append(
                    $balance,
                    MovementType::Return,
                    $qty,
                    'pos_return',
                    'pos_return',
                    $sale->id,
                    $actor,
                    'pos-ret-'.$ref.'-'.$variantId,
                    ['reason' => $reason, 'pos_sale_id' => $sale->id, 'return_ref' => $ref],
                );

                $exchangeId = null;
                if ($type === 'exchange') {
                    $exchangeId = (int) ($line['exchange_variant_id'] ?? 0);
                    $exVariant = $exchangeId ? ProductVariant::query()->with('product')->find($exchangeId) : null;
                    if (! $exVariant || ! $this->carts->isSellable($exVariant)) {
                        throw new DomainException('Exchange item is not available for sale.', 422, 'exchange_variant_unavailable');
                    }
                    if ((int) $exVariant->price_amount_minor !== (int) $orderItem->unit_price_amount_minor) {
                        throw new DomainException(
                            'Exchanges are limited to same-price items; process a return and a new sale instead.',
                            422,
                            'exchange_price_mismatch',
                        );
                    }
                    $exBalance = $this->balances->lockOrCreate($warehouseId, $exchangeId, null);
                    $this->balances->assertAvailable($exBalance, $qty);
                    $exBalance->on_hand -= $qty;
                    $exBalance->save();
                    $this->ledger->append(
                        $exBalance,
                        MovementType::Consume,
                        -$qty,
                        'pos_exchange',
                        'pos_return',
                        $sale->id,
                        $actor,
                        'pos-ex-'.$ref.'-'.$exchangeId,
                        ['pos_sale_id' => $sale->id, 'return_ref' => $ref],
                    );
                    $lineRefund = 0;
                }

                $refund += $lineRefund;
                $returned[$variantId] = (int) ($returned[$variantId] ?? 0) + $qty;
                $normalized[] = [
                    'product_variant_id' => $variantId,
                    'sku' => $orderItem->sku,
                    'name' => $orderItem->name_snapshot,
                    'quantity' => $qty,
                    'exchange_variant_id' => $exchangeId,
                    'refund_amount_minor' => $lineRefund,
                ];
            }

            $fullyReturned = $sale->order?->items->every(
                fn ($item) => (int) ($returned[(int) $item->product_variant_id] ?? 0) >= (int) $item->quantity,
            ) ?? false;

            $remainingRefundable = max(0, (int) $sale->total_amount_minor - (int) $sale->refunded_amount_minor);
            if ($type === 'return' && $fullyReturned) {
                // Final return settles any rounding residue so total refunds equal what was paid.
                $refund = $remainingRefundable;
            }
            $refund = min($refund, $remainingRefundable);

            $ret = PosReturn::query()->create([
                'return_ref' => $ref,
                'pos_sale_id' => $sale->id,
                'pos_shift_id' => $shift->id,
                'processed_by' => $actor->id,
                'type' => $type,
                'refund_amount_minor' => $type === 'return' ? $refund : 0,
                'refund_method' => $type === 'return' ? $refundMethod : null,
                'currency_code' => $sale->currency_code,
                'lines' => $normalized,
                'reason' => mb_substr($reason, 0, 255),
                'processed_at' => now(),
            ]);

            $beforeStatus = $sale->status;
            $sale->refunded_amount_minor = (int) $sale->refunded_amount_minor + (int) $ret->refund_amount_minor;
            $sale->status = $type === 'exchange'
                ? 'exchanged'
                : ($fullyReturned ? 'returned' : 'partially_returned');
            $sale->save();

            if ($type === 'return' && $sale->order && $ret->refund_amount_minor > 0) {
                $this->syncOrder($sale->order, $sale, $fullyReturned, $actor);
            }

            $this->audit->record('pos.return.processed', $ret, ['sale_status' => $beforeStatus], [
                'type' => $type,
                'sale_status' => $sale->status,
                'refund_amount_minor' => $ret->refund_amount_minor,
                'refund_method' => $ret->refund_method,
                'lines' => $normalized,
            ], $actor);

            return $ret->fresh(['sale']);
        });
    }

    /**
     * @return array<int, int> variant id => quantity already returned
     */
    private function returnedQuantities(PosSale $sale): array
    {
        $totals = [];
        foreach ($sale->returns as $ret) {
            foreach ((array) $ret->lines as $line) {
                $vid = (int) ($line['product_variant_id'] ?? 0);
                $totals[$vid] = ($totals[$vid] ?? 0) + (int) ($line['quantity'] ?? 0);
            }
        }

        return $totals;
    }

    private function unitRefund(?Order $order, int $unitPrice): int
    {
        $subtotal = (int) ($order?->subtotal_amount_minor ?? 0);
        $total = (int) ($order?->total_amount_minor ?? 0);
        if ($subtotal <= 0) {
            return 0;
        }

        return (int) floor($unitPrice * $total / $subtotal);
    }

    private function refundMethodFor(PosSale $sale): ?string
    {
        return $sale->payment_method === 'cash' ? 'cash' : null;
    }

    private function syncOrder(Order $order, PosSale $sale, bool $fullyReturned, User $actor): void
    {
        $beforePayment = $order->payment_status?->value;
        $newPayment = $fullyReturned ? PaymentStatus::Refunded : PaymentStatus::PartiallyRefunded;
        $order->payment_status = $newPayment;
        if ($fullyReturned) {
            $beforeStatus = $order->status?->value;
            $order->status = OrderStatus::Returned;
            $this->timeline->record($order, 'status', $beforeStatus, OrderStatus::Returned->value, $actor, 'POS return');
        }
        $order->save();
        $this->timeline->record($order, 'payment_status', $beforePayment, $newPayment->value, $actor, 'POS cash refund');
    }
}
