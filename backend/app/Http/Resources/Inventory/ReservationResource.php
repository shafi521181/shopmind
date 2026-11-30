<?php

namespace App\Http\Resources\Inventory;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\InventoryReservation */
class ReservationResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'reservation_ref' => $this->reservation_ref,
            'idempotency_key' => $this->idempotency_key,
            'inventory_balance_id' => $this->inventory_balance_id,
            'product_variant_id' => $this->product_variant_id,
            'owner_type' => $this->owner_type,
            'owner_id' => $this->owner_id,
            'quantity' => $this->quantity,
            'status' => $this->status instanceof \BackedEnum ? $this->status->value : $this->status,
            'expires_at' => optional($this->expires_at)?->toIso8601String(),
            'released_at' => optional($this->released_at)?->toIso8601String(),
            'consumed_at' => optional($this->consumed_at)?->toIso8601String(),
        ];
    }
}
