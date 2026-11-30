<?php

namespace App\Services\Inventory;

use App\Enums\MovementType;
use App\Models\InventoryBalance;
use App\Models\InventoryMovement;
use App\Models\User;
use Illuminate\Support\Str;

class MovementLedger
{
    /**
     * Append-only ledger write. Never update existing movements.
     *
     * @param  array<string, mixed>|null  $meta
     */
    public function append(
        InventoryBalance $balance,
        MovementType $type,
        int $quantityDelta,
        ?string $reasonCode = null,
        ?string $referenceType = null,
        ?int $referenceId = null,
        ?User $actor = null,
        ?string $idempotencyKey = null,
        ?array $meta = null,
    ): InventoryMovement {
        if ($idempotencyKey !== null) {
            $existing = InventoryMovement::query()->where('idempotency_key', $idempotencyKey)->first();
            if ($existing) {
                return $existing;
            }
        }

        return InventoryMovement::query()->create([
            'movement_ref' => 'MOV-'.strtoupper(Str::random(12)),
            'idempotency_key' => $idempotencyKey,
            'product_variant_id' => $balance->product_variant_id,
            'warehouse_id' => $balance->warehouse_id,
            'warehouse_bin_id' => $balance->warehouse_bin_id,
            'type' => $type,
            'quantity_delta' => $quantityDelta,
            'quantity_after' => $balance->on_hand,
            'reason_code' => $reasonCode,
            'meta' => $meta,
            'reference_type' => $referenceType,
            'reference_id' => $referenceId,
            'created_by' => $actor?->id,
            'occurred_at' => now(),
        ]);
    }
}
