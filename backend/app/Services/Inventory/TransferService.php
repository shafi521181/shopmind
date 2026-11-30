<?php

namespace App\Services\Inventory;

use App\Enums\MovementType;
use App\Enums\TransferStatus;
use App\Exceptions\DomainException;
use App\Models\StockTransfer;
use App\Models\StockTransferLine;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class TransferService
{
    public function __construct(
        private readonly BalanceService $balances,
        private readonly MovementLedger $ledger,
        private readonly InventoryEventPublisher $events,
        private readonly AuditLogger $audit,
        private readonly LowStockService $lowStock,
    ) {}

    /**
     * @param  array{
     *     from_warehouse_id: int,
     *     to_warehouse_id: int,
     *     notes?: string|null,
     *     idempotency_key?: string|null,
     *     lines: list<array{product_variant_id: int, quantity_sent: int}>
     * }  $data
     */
    public function create(array $data, User $actor): StockTransfer
    {
        if (! empty($data['idempotency_key'])) {
            $existing = StockTransfer::query()->where('idempotency_key', $data['idempotency_key'])->first();
            if ($existing) {
                return $existing->load('lines');
            }
        }

        if ((int) $data['from_warehouse_id'] === (int) $data['to_warehouse_id']) {
            throw new DomainException('Source and destination warehouses must differ.', 422, 'invalid_transfer');
        }

        return DB::transaction(function () use ($data, $actor) {
            $transfer = StockTransfer::query()->create([
                'transfer_number' => 'TRF-'.strtoupper(Str::random(10)),
                'idempotency_key' => $data['idempotency_key'] ?? null,
                'from_warehouse_id' => $data['from_warehouse_id'],
                'to_warehouse_id' => $data['to_warehouse_id'],
                'status' => TransferStatus::Draft,
                'notes' => $data['notes'] ?? null,
                'created_by' => $actor->id,
            ]);

            foreach ($data['lines'] as $line) {
                if ((int) $line['quantity_sent'] < 1) {
                    throw new DomainException('Transfer line quantity must be at least 1.', 422, 'invalid_quantity');
                }
                StockTransferLine::query()->create([
                    'stock_transfer_id' => $transfer->id,
                    'product_variant_id' => $line['product_variant_id'],
                    'quantity_sent' => (int) $line['quantity_sent'],
                    'quantity_received' => 0,
                ]);
            }

            return $transfer->load('lines');
        });
    }

    public function ship(StockTransfer $transfer, User $actor): StockTransfer
    {
        if ($transfer->status !== TransferStatus::Draft) {
            throw new DomainException('Only draft transfers can be shipped.', 422, 'invalid_transfer_state');
        }

        return DB::transaction(function () use ($transfer, $actor) {
            $locked = StockTransfer::query()->whereKey($transfer->id)->lockForUpdate()->firstOrFail();
            if ($locked->status !== TransferStatus::Draft) {
                return $locked->load('lines');
            }

            $locked->load('lines');
            foreach ($locked->lines as $line) {
                $balance = $this->balances->lockOrCreate(
                    (int) $locked->from_warehouse_id,
                    (int) $line->product_variant_id,
                );
                $this->balances->assertAvailable($balance, (int) $line->quantity_sent);

                $balance->on_hand -= $line->quantity_sent;
                $balance->save();

                $this->ledger->append(
                    $balance,
                    MovementType::TransferOut,
                    -$line->quantity_sent,
                    'transfer_ship',
                    'transfer',
                    $locked->id,
                    $actor,
                    'mov-trf-out-'.$locked->id.'-'.$line->id,
                );

                $this->lowStock->evaluate($balance);
            }

            $locked->status = TransferStatus::InTransit;
            $locked->shipped_at = now();
            $locked->save();

            $this->events->publish('inventory.transfer.shipped', [
                'transfer_number' => $locked->transfer_number,
            ]);

            $this->audit->record(
                action: 'inventory.transfer.shipped',
                subject: $locked,
                before: ['status' => 'draft'],
                after: ['status' => 'in_transit'],
                actor: $actor,
            );

            return $locked->load('lines');
        });
    }

    public function receive(StockTransfer $transfer, User $actor, ?array $receivedQuantities = null): StockTransfer
    {
        // Idempotent: already-received transfers return as-is (no second stock post).
        if ($transfer->status === TransferStatus::Received) {
            return $transfer->loadMissing('lines');
        }
        if ($transfer->status !== TransferStatus::InTransit) {
            throw new DomainException('Only in-transit transfers can be received.', 422, 'invalid_transfer_state');
        }

        return DB::transaction(function () use ($transfer, $actor, $receivedQuantities) {
            $locked = StockTransfer::query()->whereKey($transfer->id)->lockForUpdate()->firstOrFail();
            if ($locked->status === TransferStatus::Received) {
                return $locked->load('lines');
            }
            if ($locked->status !== TransferStatus::InTransit) {
                throw new DomainException('Only in-transit transfers can be received.', 422, 'invalid_transfer_state');
            }

            $locked->load('lines');
            $shortfallTotal = 0;
            foreach ($locked->lines as $line) {
                $qty = $receivedQuantities[$line->id] ?? $line->quantity_sent;
                $qty = (int) $qty;
                if ($qty < 0 || $qty > $line->quantity_sent) {
                    throw new DomainException('Invalid received quantity for transfer line.', 422, 'invalid_quantity');
                }

                if ($qty > 0) {
                    $balance = $this->balances->lockOrCreate(
                        (int) $locked->to_warehouse_id,
                        (int) $line->product_variant_id,
                    );
                    $balance->on_hand += $qty;
                    $balance->save();

                    $this->ledger->append(
                        $balance,
                        MovementType::TransferIn,
                        $qty,
                        'transfer_receive',
                        'transfer',
                        $locked->id,
                        $actor,
                        'mov-trf-in-'.$locked->id.'-'.$line->id,
                    );

                    $this->lowStock->evaluate($balance);
                }

                // Under-receive: restore unreceived units to source so stock is not silently lost.
                $shortfall = (int) $line->quantity_sent - $qty;
                if ($shortfall > 0) {
                    $shortfallTotal += $shortfall;
                    $source = $this->balances->lockOrCreate(
                        (int) $locked->from_warehouse_id,
                        (int) $line->product_variant_id,
                    );
                    $source->on_hand += $shortfall;
                    $source->save();

                    $this->ledger->append(
                        $source,
                        MovementType::TransferIn,
                        $shortfall,
                        'transfer_shortfall_return',
                        'transfer',
                        $locked->id,
                        $actor,
                        'mov-trf-shortfall-'.$locked->id.'-'.$line->id,
                        [
                            'quantity_sent' => (int) $line->quantity_sent,
                            'quantity_received' => $qty,
                            'shortfall' => $shortfall,
                        ],
                    );

                    $this->lowStock->evaluate($source);
                }

                $line->quantity_received = $qty;
                $line->save();
            }

            $locked->status = TransferStatus::Received;
            $locked->received_at = now();
            $locked->save();

            $this->events->publish('inventory.transfer.received', [
                'transfer_number' => $locked->transfer_number,
                'shortfall_units' => $shortfallTotal,
            ]);

            $this->audit->record(
                action: 'inventory.transfer.received',
                subject: $locked,
                before: ['status' => 'in_transit'],
                after: [
                    'status' => 'received',
                    'shortfall_units' => $shortfallTotal,
                ],
                actor: $actor,
            );

            return $locked->load('lines');
        });
    }

    public function cancel(StockTransfer $transfer, User $actor): StockTransfer
    {
        if ($transfer->status !== TransferStatus::Draft) {
            throw new DomainException('Only draft transfers can be cancelled.', 422, 'invalid_transfer_state');
        }

        $transfer->status = TransferStatus::Cancelled;
        $transfer->save();

        $this->audit->record(
            action: 'inventory.transfer.cancelled',
            subject: $transfer,
            before: ['status' => 'draft'],
            after: ['status' => 'cancelled'],
            actor: $actor,
        );

        return $transfer;
    }
}
