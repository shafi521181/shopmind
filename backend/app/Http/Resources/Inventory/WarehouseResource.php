<?php

namespace App\Http\Resources\Inventory;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Warehouse */
class WarehouseResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'name' => $this->name,
            'status' => $this->status,
            'division' => $this->division,
            'district' => $this->district,
            'address' => $this->address,
            'phone' => $this->phone,
            'is_default' => $this->is_default,
            'bins' => $this->whenLoaded('bins', fn () => $this->bins->map(fn ($b) => [
                'id' => $b->id,
                'code' => $b->code,
                'name' => $b->name,
                'status' => $b->status,
            ])->values()),
        ];
    }
}
