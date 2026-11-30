<?php

namespace App\Services\Inventory;

use App\Enums\InventoryClassification;
use App\Exceptions\DomainException;
use App\Models\CycleCount;
use App\Models\CycleCountLine;
use App\Models\InventoryBalance;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CycleCountService
{
    public function __construct(
        private readonly AdjustmentService $adjustments,
        private readonly AuditLogger $audit,
        private readonly InventoryEventPublisher $events,
    ) {}

    /**
     * @param  array{
     *     warehouse_id: int,
     *     lines: list<array{product_variant_id: int, warehouse_bin_id?: int|null, counted_quantity: int}>
     * }  $data
     */
    public function create(array $data, User $actor): CycleCount
    {
        return DB::transaction(function () use ($data, $actor) {
            $count = CycleCount::query()->create([
                'count_number' => 'CC-'.strtoupper(Str::random(10)),
                'warehouse_id' => $data['warehouse_id'],
                'status' => 'draft',
                'created_by' => $actor->id,
            ]);

            foreach ($data['lines'] as $row) {
                $balanceQuery = InventoryBalance::query()
                    ->where('warehouse_id', $data['warehouse_id'])
                    ->where('product_variant_id', $row['product_variant_id']);
                if (empty($row['warehouse_bin_id'])) {
                    $balanceQuery->whereNull('warehouse_bin_id');
                } else {
                    $balanceQuery->where('warehouse_bin_id', $row['warehouse_bin_id']);
                }
                $balance = $balanceQuery->first();
                $system = $balance?->on_hand ?? 0;
                $counted = (int) $row['counted_quantity'];

                CycleCountLine::query()->create([
                    'cycle_count_id' => $count->id,
                    'product_variant_id' => $row['product_variant_id'],
                    'warehouse_bin_id' => $row['warehouse_bin_id'] ?? null,
                    'system_quantity' => $system,
                    'counted_quantity' => $counted,
                    'variance' => $counted - $system,
                    'status' => 'open',
                ]);
            }

            return $count->load('lines');
        });
    }

    public function post(CycleCount $count, User $actor): CycleCount
    {
        if (! in_array($count->status, ['draft', 'in_progress', 'pending_approval'], true)) {
            throw new DomainException('Cycle count cannot be posted in its current state.', 422, 'invalid_cycle_count_state');
        }

        return DB::transaction(function () use ($count, $actor) {
            $locked = CycleCount::query()->whereKey($count->id)->lockForUpdate()->firstOrFail();
            if ($locked->status === 'posted') {
                return $locked->load('lines');
            }

            $locked->load('lines');
            $needsApproval = $locked->lines->contains(
                fn (CycleCountLine $line) => abs($line->variance) >= AdjustmentService::APPROVAL_THRESHOLD
            );

            if ($needsApproval && ! $actor->hasPermission('inventory.approve')) {
                $locked->status = 'pending_approval';
                $locked->save();
                $this->events->publish('inventory.cycle_count.pending_approval', [
                    'count_number' => $locked->count_number,
                ]);

                return $locked->load('lines');
            }

            foreach ($locked->lines as $line) {
                if ($line->variance === 0) {
                    $line->status = 'skipped';
                    $line->save();

                    continue;
                }

                $this->adjustments->request([
                    'warehouse_id' => $locked->warehouse_id,
                    'warehouse_bin_id' => $line->warehouse_bin_id,
                    'product_variant_id' => $line->product_variant_id,
                    'quantity_delta' => $line->variance,
                    'classification' => InventoryClassification::OnHand->value,
                    'reason_code' => 'cycle_count',
                    'notes' => 'Cycle count '.$locked->count_number,
                    'idempotency_key' => 'cc-'.$locked->id.'-'.$line->id,
                ], $actor);

                $line->status = 'adjusted';
                $line->save();
            }

            $locked->status = 'posted';
            $locked->posted_by = $actor->id;
            $locked->posted_at = now();
            $locked->save();

            $this->audit->record(
                action: 'inventory.cycle_count.posted',
                subject: $locked,
                before: null,
                after: ['count_number' => $locked->count_number],
                actor: $actor,
            );

            $this->events->publish('inventory.cycle_count.posted', [
                'count_number' => $locked->count_number,
            ]);

            return $locked->load('lines');
        });
    }
}
