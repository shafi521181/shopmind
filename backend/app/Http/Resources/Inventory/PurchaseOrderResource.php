<?php

namespace App\Http\Resources\Inventory;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\PurchaseOrder */
class PurchaseOrderResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'po_number' => $this->po_number,
            'number' => $this->po_number,
            'supplier_id' => $this->supplier_id,
            'warehouse_id' => $this->warehouse_id,
            'status' => $this->status instanceof \BackedEnum ? $this->status->value : $this->status,
            'currency_code' => $this->currency_code,
            'subtotal_amount_minor' => $this->subtotal_amount_minor,
            'tax_amount_minor' => $this->tax_amount_minor,
            'total_amount_minor' => $this->total_amount_minor,
            'expected_at' => optional($this->expected_at)?->toDateString(),
            'submitted_at' => optional($this->submitted_at)?->toIso8601String(),
            'lines' => $this->whenLoaded('lines', fn () => $this->lines->map(fn ($l) => [
                'id' => $l->id,
                'product_variant_id' => $l->product_variant_id,
                'quantity_ordered' => $l->quantity_ordered,
                'quantity_received' => $l->quantity_received,
                'quantity_open' => $l->quantityOpen(),
                'unit_cost_amount_minor' => $l->unit_cost_amount_minor,
            ])->values()),
            'note' => 'Submitted PO quantities increase incoming only; they are not sellable until GRN.',
        ];
    }
}
