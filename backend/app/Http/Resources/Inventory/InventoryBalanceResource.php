<?php

namespace App\Http\Resources\Inventory;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\InventoryBalance */
class InventoryBalanceResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $available = (int) $this->on_hand - (int) $this->reserved;

        return [
            'id' => $this->id,
            'warehouse_id' => $this->warehouse_id,
            'warehouse_bin_id' => $this->warehouse_bin_id,
            'product_variant_id' => $this->product_variant_id,
            'available' => $available,
            'warehouse' => $this->whenLoaded('warehouse', fn () => $this->warehouse ? [
                'id' => $this->warehouse->id,
                'code' => $this->warehouse->code,
                'name' => $this->warehouse->name,
            ] : null),
            'variant' => $this->whenLoaded('variant', fn () => $this->variant ? [
                'id' => $this->variant->id,
                'sku' => $this->variant->sku,
                'name' => $this->variant->name,
                'product_id' => $this->variant->product_id,
                'product' => $this->variant->relationLoaded('product') && $this->variant->product ? [
                    'id' => $this->variant->product->id,
                    'name' => $this->variant->product->name,
                    'slug' => $this->variant->product->slug,
                ] : null,
            ] : null),
            'classifications' => $this->classificationSnapshot(),
            'reorder_point' => $this->reorder_point,
            'reorder_quantity' => $this->reorder_quantity,
            'updated_at' => optional($this->updated_at)?->toIso8601String(),
        ];
    }
}
