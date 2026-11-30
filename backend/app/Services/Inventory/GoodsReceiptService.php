<?php

namespace App\Services\Inventory;

use App\Enums\MovementType;
use App\Enums\PurchaseOrderStatus;
use App\Exceptions\DomainException;
use App\Models\GoodsReceipt;
use App\Models\GoodsReceiptLine;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderLine;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class GoodsReceiptService
{
    public function __construct(
        private readonly BalanceService $balances,
        private readonly MovementLedger $ledger,
        private readonly InventoryEventPublisher $events,
        private readonly AuditLogger $audit,
        private readonly LowStockService $lowStock,
    ) {}

    /**
     * Post a GRN — only then does stock become sellable (on_hand ↑, incoming ↓).
     *
     * @param  array{
     *     purchase_order_id: int,
     *     warehouse_id?: int|null,
     *     notes?: string|null,
     *     idempotency_key?: string|null,
     *     lines: list<array{purchase_order_line_id: int, quantity_received: int, warehouse_bin_id?: int|null}>
     * }  $data
     */
    public function receive(array $data, User $actor): GoodsReceipt
    {
        if (! empty($data['idempotency_key'])) {
            $existing = GoodsReceipt::query()->where('idempotency_key', $data['idempotency_key'])->first();
            if ($existing) {
                return $existing->load('lines');
            }
        }

        return DB::transaction(function () use ($data, $actor) {
            /** @var PurchaseOrder $po */
            $po = PurchaseOrder::query()->whereKey($data['purchase_order_id'])->lockForUpdate()->firstOrFail();

            if (! in_array($po->status, [PurchaseOrderStatus::Submitted, PurchaseOrderStatus::Partial], true)) {
                throw new DomainException('Purchase order is not open for receiving.', 422, 'invalid_po_state');
            }

            $warehouseId = (int) ($data['warehouse_id'] ?? $po->warehouse_id);
            if ($warehouseId !== (int) $po->warehouse_id) {
                throw new DomainException('Goods must be received into the PO warehouse.', 422, 'warehouse_mismatch');
            }

            $receipt = GoodsReceipt::query()->create([
                'receipt_number' => 'GRN-'.strtoupper(Str::random(10)),
                'idempotency_key' => $data['idempotency_key'] ?? null,
                'purchase_order_id' => $po->id,
                'warehouse_id' => $warehouseId,
                'status' => 'posted',
                'notes' => $data['notes'] ?? null,
                'received_by' => $actor->id,
                'received_at' => now(),
            ]);

            foreach ($data['lines'] as $row) {
                /** @var PurchaseOrderLine $poLine */
                $poLine = PurchaseOrderLine::query()
                    ->whereKey($row['purchase_order_line_id'])
                    ->where('purchase_order_id', $po->id)
                    ->lockForUpdate()
                    ->firstOrFail();

                $qty = (int) $row['quantity_received'];
                if ($qty < 1) {
                    throw new DomainException('Received quantity must be at least 1.', 422, 'invalid_quantity');
                }
                if ($qty > $poLine->quantityOpen()) {
                    throw new DomainException(
                        'Cannot receive more than open PO quantity.',
                        422,
                        'over_receive',
                    );
                }

                $balance = $this->balances->lockOrCreate(
                    $warehouseId,
                    (int) $poLine->product_variant_id,
                    $row['warehouse_bin_id'] ?? null,
                );

                // Convert incoming → on_hand (sellable). Never treat PO qty as sellable before this.
                $balance->incoming = max(0, $balance->incoming - $qty);
                $balance->on_hand += $qty;
                $balance->save();

                $poLine->quantity_received += $qty;
                $poLine->save();

                $grnLine = GoodsReceiptLine::query()->create([
                    'goods_receipt_id' => $receipt->id,
                    'purchase_order_line_id' => $poLine->id,
                    'product_variant_id' => $poLine->product_variant_id,
                    'quantity_received' => $qty,
                ]);

                $this->ledger->append(
                    $balance,
                    MovementType::Receive,
                    $qty,
                    'goods_receipt',
                    'goods_receipt',
                    $receipt->id,
                    $actor,
                    ($data['idempotency_key'] ?? null)
                        ? 'mov-grn-'.$data['idempotency_key'].'-'.$poLine->id
                        : 'mov-grn-'.$receipt->id.'-'.$grnLine->id,
                    [
                        'incoming_delta' => -$qty,
                        'available_to_sell' => $balance->available(),
                    ],
                );

                $this->lowStock->evaluate($balance);
            }

            $po->load('lines');
            $allReceived = $po->lines->every(fn (PurchaseOrderLine $l) => $l->quantity_received >= $l->quantity_ordered);
            $anyReceived = $po->lines->contains(fn (PurchaseOrderLine $l) => $l->quantity_received > 0);
            $po->status = $allReceived
                ? PurchaseOrderStatus::Received
                : ($anyReceived ? PurchaseOrderStatus::Partial : $po->status);
            $po->save();

            $this->events->publish('inventory.grn.posted', [
                'receipt_number' => $receipt->receipt_number,
                'po_number' => $po->po_number,
                'po_status' => $po->status->value,
            ]);

            $this->audit->record(
                action: 'inventory.grn.posted',
                subject: $receipt,
                before: null,
                after: ['receipt_number' => $receipt->receipt_number, 'po_id' => $po->id],
                actor: $actor,
            );

            return $receipt->load('lines');
        });
    }
}
