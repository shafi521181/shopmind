<?php

namespace App\Services\Inventory;

use App\Enums\InventoryClassification;
use App\Enums\MovementType;
use App\Exceptions\DomainException;
use App\Models\ApprovalRequest;
use App\Models\InventoryAdjustment;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AdjustmentService
{
    /** Absolute delta requiring inventory.approve before posting. */
    public const APPROVAL_THRESHOLD = 50;

    public function __construct(
        private readonly BalanceService $balances,
        private readonly MovementLedger $ledger,
        private readonly InventoryEventPublisher $events,
        private readonly AuditLogger $audit,
        private readonly LowStockService $lowStock,
    ) {}

    /**
     * @param  array{
     *     warehouse_id: int,
     *     product_variant_id: int,
     *     warehouse_bin_id?: int|null,
     *     quantity_delta: int,
     *     classification?: string,
     *     reason_code: string,
     *     notes?: string|null,
     *     idempotency_key?: string|null
     * }  $data
     */
    public function request(array $data, User $actor): InventoryAdjustment
    {
        if (! empty($data['idempotency_key'])) {
            $existing = InventoryAdjustment::query()
                ->where('idempotency_key', $data['idempotency_key'])
                ->first();
            if ($existing) {
                return $existing;
            }
        }

        $delta = (int) $data['quantity_delta'];
        if ($delta === 0) {
            throw new DomainException('Adjustment quantity_delta cannot be zero.', 422, 'invalid_quantity');
        }

        $classification = InventoryClassification::from($data['classification'] ?? 'on_hand');
        $needsApproval = abs($delta) >= self::APPROVAL_THRESHOLD
            && ! $actor->hasPermission('inventory.approve');

        return DB::transaction(function () use ($data, $actor, $delta, $classification, $needsApproval) {
            $adjustment = InventoryAdjustment::query()->create([
                'adjustment_ref' => 'ADJ-'.strtoupper(Str::random(10)),
                'idempotency_key' => $data['idempotency_key'] ?? null,
                'warehouse_id' => $data['warehouse_id'],
                'warehouse_bin_id' => $data['warehouse_bin_id'] ?? null,
                'product_variant_id' => $data['product_variant_id'],
                'classification' => $classification->value,
                'quantity_delta' => $delta,
                'reason_code' => $data['reason_code'],
                'notes' => $data['notes'] ?? null,
                'status' => $needsApproval ? 'pending_approval' : 'posted',
                'created_by' => $actor->id,
            ]);

            if ($needsApproval) {
                $approval = ApprovalRequest::query()->create([
                    'request_ref' => 'APR-'.strtoupper(Str::random(10)),
                    'workflow' => 'inventory.adjustment',
                    'subject_type' => $adjustment->getMorphClass(),
                    'subject_id' => $adjustment->id,
                    'status' => 'pending',
                    'requested_by' => $actor->id,
                    'payload' => [
                        'adjustment_ref' => $adjustment->adjustment_ref,
                        'quantity_delta' => $delta,
                        'reason_code' => $data['reason_code'],
                    ],
                ]);
                $adjustment->update(['approval_request_id' => $approval->id]);

                $this->events->publish('inventory.adjustment.pending_approval', [
                    'adjustment_ref' => $adjustment->adjustment_ref,
                    'quantity_delta' => $delta,
                ]);

                return $adjustment->fresh();
            }

            $this->applyPosted($adjustment, $actor);

            return $adjustment->fresh();
        });
    }

    public function approve(InventoryAdjustment $adjustment, User $approver, ?string $note = null): InventoryAdjustment
    {
        if (! $approver->hasPermission('inventory.approve')) {
            throw new DomainException('Missing inventory.approve permission.', 403, 'forbidden');
        }

        if ($adjustment->status !== 'pending_approval') {
            throw new DomainException('Adjustment is not pending approval.', 422, 'invalid_adjustment_state');
        }

        return DB::transaction(function () use ($adjustment, $approver, $note) {
            $locked = InventoryAdjustment::query()->whereKey($adjustment->id)->lockForUpdate()->firstOrFail();
            if ($locked->status !== 'pending_approval') {
                return $locked;
            }

            if ($locked->approval_request_id) {
                ApprovalRequest::query()->whereKey($locked->approval_request_id)->update([
                    'status' => 'approved',
                    'decided_by' => $approver->id,
                    'decided_at' => now(),
                    'decision_note' => $note,
                ]);
            }

            $locked->status = 'posted';
            $locked->approved_by = $approver->id;
            $locked->approved_at = now();
            $locked->save();

            $this->applyPosted($locked, $approver);

            return $locked->fresh();
        });
    }

    public function reject(InventoryAdjustment $adjustment, User $approver, ?string $note = null): InventoryAdjustment
    {
        if (! $approver->hasPermission('inventory.approve')) {
            throw new DomainException('Missing inventory.approve permission.', 403, 'forbidden');
        }

        return DB::transaction(function () use ($adjustment, $approver, $note) {
            $locked = InventoryAdjustment::query()->whereKey($adjustment->id)->lockForUpdate()->firstOrFail();
            if ($locked->status !== 'pending_approval') {
                throw new DomainException('Adjustment is not pending approval.', 422, 'invalid_adjustment_state');
            }

            if ($locked->approval_request_id) {
                ApprovalRequest::query()->whereKey($locked->approval_request_id)->update([
                    'status' => 'rejected',
                    'decided_by' => $approver->id,
                    'decided_at' => now(),
                    'decision_note' => $note,
                ]);
            }

            $locked->status = 'rejected';
            $locked->approved_by = $approver->id;
            $locked->approved_at = now();
            $locked->save();

            return $locked;
        });
    }

    /**
     * Reclassify stock between sellable / damaged / quarantine / blocked without changing physical total.
     *
     * @param  array{warehouse_id: int, product_variant_id: int, warehouse_bin_id?: int|null, quantity: int, from: string, to: string, reason_code: string}  $data
     */
    public function reclassify(array $data, User $actor): InventoryAdjustment
    {
        $qty = (int) $data['quantity'];
        if ($qty < 1) {
            throw new DomainException('Quantity must be at least 1.', 422, 'invalid_quantity');
        }

        $from = InventoryClassification::from($data['from']);
        $to = InventoryClassification::from($data['to']);
        if ($from === $to) {
            throw new DomainException('from and to classifications must differ.', 422, 'invalid_classification');
        }

        return DB::transaction(function () use ($data, $actor, $qty, $from, $to) {
            $balance = $this->balances->lockOrCreate(
                (int) $data['warehouse_id'],
                (int) $data['product_variant_id'],
                $data['warehouse_bin_id'] ?? null,
            );

            $fromCol = $this->column($from);
            $toCol = $this->column($to);

            if ($from === InventoryClassification::OnHand) {
                // Moving out of sellable pool — ensure available covers qty
                $this->balances->assertAvailable($balance, $qty);
                // on_hand unchanged; increase non-sellable bucket and also track via reserved? 
                // Model: non-sellable are portions OF on_hand.
                // So we only increase damaged/quarantine/blocked; on_hand stays.
                $balance->{$toCol} += $qty;
            } elseif ($to === InventoryClassification::OnHand) {
                if ($balance->{$fromCol} < $qty) {
                    throw new DomainException('Insufficient classified stock to reclassify.', 422, 'insufficient_classified_stock');
                }
                $balance->{$fromCol} -= $qty;
            } else {
                if ($balance->{$fromCol} < $qty) {
                    throw new DomainException('Insufficient classified stock to reclassify.', 422, 'insufficient_classified_stock');
                }
                $balance->{$fromCol} -= $qty;
                $balance->{$toCol} += $qty;
            }

            // Guard: classified portions cannot exceed on_hand
            if (($balance->damaged + $balance->quarantine + $balance->blocked + $balance->reserved) > $balance->on_hand) {
                throw new DomainException('Classification exceeds on-hand quantity.', 422, 'classification_overflow');
            }

            $balance->save();

            $adjustment = InventoryAdjustment::query()->create([
                'adjustment_ref' => 'ADJ-'.strtoupper(Str::random(10)),
                'warehouse_id' => $balance->warehouse_id,
                'warehouse_bin_id' => $balance->warehouse_bin_id,
                'product_variant_id' => $balance->product_variant_id,
                'classification' => $to->value,
                'quantity_delta' => $qty,
                'reason_code' => $data['reason_code'],
                'notes' => 'reclassify:'.$from->value.'->'.$to->value,
                'status' => 'posted',
                'created_by' => $actor->id,
                'approved_by' => $actor->id,
                'approved_at' => now(),
            ]);

            $this->ledger->append(
                $balance,
                MovementType::Classify,
                0,
                $data['reason_code'],
                'adjustment',
                $adjustment->id,
                $actor,
                null,
                ['from' => $from->value, 'to' => $to->value, 'quantity' => $qty],
            );

            $this->lowStock->evaluate($balance);

            return $adjustment;
        });
    }

    private function applyPosted(InventoryAdjustment $adjustment, User $actor): void
    {
        $balance = $this->balances->lockOrCreate(
            (int) $adjustment->warehouse_id,
            (int) $adjustment->product_variant_id,
            $adjustment->warehouse_bin_id,
        );

        $classification = InventoryClassification::from($adjustment->classification);
        $delta = (int) $adjustment->quantity_delta;

        if ($classification === InventoryClassification::OnHand) {
            $newOnHand = $balance->on_hand + $delta;
            if ($newOnHand < 0) {
                throw new DomainException('Adjustment would make on_hand negative.', 422, 'negative_stock');
            }
            if ($newOnHand < ($balance->reserved + $balance->damaged + $balance->quarantine + $balance->blocked)) {
                throw new DomainException('Adjustment would break reserved/classified invariants.', 422, 'invariant_violation');
            }
            $balance->on_hand = $newOnHand;
        } else {
            $col = $this->column($classification);
            $newVal = $balance->{$col} + $delta;
            if ($newVal < 0) {
                throw new DomainException('Classification quantity cannot be negative.', 422, 'negative_stock');
            }
            $balance->{$col} = $newVal;
            if (($balance->damaged + $balance->quarantine + $balance->blocked + $balance->reserved) > $balance->on_hand) {
                throw new DomainException('Classification exceeds on-hand quantity.', 422, 'classification_overflow');
            }
        }

        $balance->save();

        $this->ledger->append(
            $balance,
            MovementType::Adjust,
            $classification === InventoryClassification::OnHand ? $delta : 0,
            $adjustment->reason_code,
            'adjustment',
            $adjustment->id,
            $actor,
            $adjustment->idempotency_key ? 'mov-adj-'.$adjustment->idempotency_key : null,
            $balance->classificationSnapshot(),
        );

        $this->audit->record(
            action: 'inventory.adjustment.posted',
            subject: $adjustment,
            before: null,
            after: [
                'adjustment_ref' => $adjustment->adjustment_ref,
                'quantity_delta' => $delta,
                'classification' => $classification->value,
            ],
            actor: $actor,
        );

        $this->events->publish('inventory.adjustment.posted', [
            'adjustment_ref' => $adjustment->adjustment_ref,
            'available_to_sell' => $balance->available(),
        ]);

        $this->lowStock->evaluate($balance);
    }

    private function column(InventoryClassification $classification): string
    {
        return match ($classification) {
            InventoryClassification::OnHand => 'on_hand',
            InventoryClassification::Damaged => 'damaged',
            InventoryClassification::Quarantine => 'quarantine',
            InventoryClassification::Blocked => 'blocked',
        };
    }
}
