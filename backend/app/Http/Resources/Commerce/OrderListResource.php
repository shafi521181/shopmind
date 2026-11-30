<?php

namespace App\Http\Resources\Commerce;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Order */
class OrderListResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $first = $this->relationLoaded('items') ? $this->items->first() : null;
        $product = $first?->variant?->product;
        $media = $product?->media?->firstWhere('is_primary', true) ?? $product?->media?->first();

        return [
            'order_number' => $this->order_number,
            'placed_at' => optional($this->placed_at)?->toIso8601String(),
            'status' => $this->status instanceof \BackedEnum ? $this->status->value : $this->status,
            'payment_status' => $this->payment_status instanceof \BackedEnum ? $this->payment_status->value : $this->payment_status,
            'fulfillment_status' => $this->fulfillment_status instanceof \BackedEnum ? $this->fulfillment_status->value : $this->fulfillment_status,
            'shipping_status' => $this->shipping_status instanceof \BackedEnum ? $this->shipping_status->value : $this->shipping_status,
            'currency_code' => $this->currency_code,
            'total_amount_minor' => $this->total_amount_minor,
            'payment_method_code' => $this->payment_method_code,
            'preview' => $first ? [
                'name' => $product?->name ?: $first->name_snapshot,
                'sku' => $first->sku,
                'quantity' => $first->quantity,
                'image_url' => $media?->url(),
                'image_alt' => $media?->alt_text,
            ] : null,
        ];
    }
}
