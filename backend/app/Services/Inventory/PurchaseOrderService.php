<?php

namespace App\Services\Inventory;

use App\Enums\MovementType;
use App\Enums\PurchaseOrderStatus;
use App\Exceptions\DomainException;
use App\Models\PurchaseOrder;
use App\Models\PurchaseOrderLine;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PurchaseOrderService
{
    public function __construct(
        private readonly BalanceService $balances,
        private readonly MovementLedger $ledger,
        private readonly InventoryEventPublisher $events,
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @param  array{
     *     supplier_id: int,
     *     warehouse_id: int,
     *     currency_code?: string,
     *     expected_at?: string|null,
     *     idempotency_key?: string|null,
     *     tax_amount_minor?: int,
     *     lines: list<array{product_variant_id: int, quantity_ordered: int, unit_cost_amount_minor: int}>
     * }  $data
     */
    public function create(array $data, User $actor): PurchaseOrder
    {
        if (! empty($data['idempotency_key'])) {
            $existing = PurchaseOrder::query()->where('idempotency_key', $data['idempotency_key'])->first();
            if ($existing) {
                return $existing->load('lines');
            }
        }

        return DB::transaction(function () use ($data, $actor) {
            $subtotal = 0;
            foreach ($data['lines'] as $line) {
                if ((int) $line['quantity_ordered'] < 1) {
                    throw new DomainException('PO line quantity must be at least 1.', 422, 'invalid_quantity');
                }
                $subtotal += (int) $line['quantity_ordered'] * (int) $line['unit_cost_amount_minor'];
            }
            $tax = (int) ($data['tax_amount_minor'] ?? 0);

            $po = PurchaseOrder::query()->create([
                'po_number' => 'PO-'.strtoupper(Str::random(10)),
                'idempotency_key' => $data['idempotency_key'] ?? null,
                'supplier_id' => $data['supplier_id'],
                'warehouse_id' => $data['warehouse_id'],
                'status' => PurchaseOrderStatus::Draft,
                'currency_code' => $data['currency_code'] ?? 'BDT',
                'subtotal_amount_minor' => $subtotal,
                'tax_amount_minor' => $tax,
                'total_amount_minor' => $subtotal + $tax,
                'expected_at' => $data['expected_at'] ?? null,
                'created_by' => $actor->id,
            ]);

            foreach ($data['lines'] as $line) {
                PurchaseOrderLine::query()->create([
                    'purchase_order_id' => $po->id,
                    'product_variant_id' => $line['product_variant_id'],
                    'quantity_ordered' => (int) $line['quantity_ordered'],
                    'quantity_received' => 0,
                    'unit_cost_amount_minor' => (int) $line['unit_cost_amount_minor'],
                ]);
            }

            $this->audit->record(
                action: 'inventory.po.created',
                subject: $po,
                before: null,
                after: ['po_number' => $po->po_number, 'status' => 'draft'],
                actor: $actor,
            );

            return $po->load('lines');
        });
    }

    /**
     * Submit PO — increases incoming (NOT sellable).
     */
    public function submit(PurchaseOrder $po, User $actor): PurchaseOrder
    {
        if ($po->status !== PurchaseOrderStatus::Draft) {
            throw new DomainException('Only draft purchase orders can be submitted.', 422, 'invalid_po_state');
        }

        return DB::transaction(function () use ($po, $actor) {
            $locked = PurchaseOrder::query()->whereKey($po->id)->lockForUpdate()->firstOrFail();
            if ($locked->status !== PurchaseOrderStatus::Draft) {
                return $locked->load('lines');
            }

            $locked->load('lines');
            foreach ($locked->lines as $line) {
                $balance = $this->balances->lockOrCreate(
                    (int) $locked->warehouse_id,
                    (int) $line->product_variant_id,
                );
                $balance->incoming += $line->quantity_ordered;
                $balance->save();

                $this->ledger->append(
                    $balance,
                    MovementType::Incoming,
                    0,
                    'po_submit',
                    'purchase_order',
                    $locked->id,
                    $actor,
                    'mov-po-in-'.$locked->id.'-'.$line->id,
                    [
                        'incoming_delta' => $line->quantity_ordered,
                        'available_to_sell' => $balance->available(),
                        'note' => 'Incoming is not sellable until goods receipt.',
                    ],
                );
            }

            $locked->status = PurchaseOrderStatus::Submitted;
            $locked->submitted_at = now();
            $locked->save();

            $this->events->publish('inventory.po.submitted', [
                'po_number' => $locked->po_number,
                'warehouse_id' => $locked->warehouse_id,
            ]);

            return $locked->load('lines');
        });
    }

    public function cancel(PurchaseOrder $po, User $actor): PurchaseOrder
    {
        if (! in_array($po->status, [PurchaseOrderStatus::Draft, PurchaseOrderStatus::Submitted, PurchaseOrderStatus::Partial], true)) {
            throw new DomainException('Purchase order cannot be cancelled in its current state.', 422, 'invalid_po_state');
        }

        return DB::transaction(function () use ($po, $actor) {
            $locked = PurchaseOrder::query()->whereKey($po->id)->lockForUpdate()->firstOrFail();
            if ($locked->status === PurchaseOrderStatus::Cancelled) {
                return $locked->load('lines');
            }

            $locked->load('lines');
            if (in_array($locked->status, [PurchaseOrderStatus::Submitted, PurchaseOrderStatus::Partial], true)) {
                foreach ($locked->lines as $line) {
                    $open = $line->quantityOpen();
                    if ($open < 1) {
                        continue;
                    }
                    $balance = $this->balances->lockOrCreate(
                        (int) $locked->warehouse_id,
                        (int) $line->product_variant_id,
                    );
                    $balance->incoming = max(0, $balance->incoming - $open);
                    $balance->save();

                    $this->ledger->append(
                        $balance,
                        MovementType::IncomingReverse,
                        0,
                        'po_cancel',
                        'purchase_order',
                        $locked->id,
                        $actor,
                        'mov-po-cancel-'.$locked->id.'-'.$line->id,
                        ['incoming_delta' => -$open],
                    );
                }
            }

            $locked->status = PurchaseOrderStatus::Cancelled;
            $locked->cancelled_at = now();
            $locked->save();

            return $locked->load('lines');
        });
    }
}
