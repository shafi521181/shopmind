<?php

namespace App\Http\Resources\Commerce;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Slim staff order directory row — omits full item/timeline/payment graphs.
 *
 * @mixin \App\Models\Order
 */
class AdminOrderListResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $itemCount = null;
        if ($this->relationLoaded('items')) {
            $itemCount = $this->items->count();
        } elseif (isset($this->items_count)) {
            $itemCount = (int) $this->items_count;
        }

        return [
            'id' => $this->id,
            'order_number' => $this->order_number,
            'channel' => $this->channel ?? 'storefront',
            'status' => $this->status instanceof \BackedEnum ? $this->status->value : $this->status,
            'payment_status' => $this->payment_status instanceof \BackedEnum ? $this->payment_status->value : $this->payment_status,
            'fulfillment_status' => $this->fulfillment_status instanceof \BackedEnum ? $this->fulfillment_status->value : $this->fulfillment_status,
            'shipping_status' => $this->shipping_status instanceof \BackedEnum ? $this->shipping_status->value : $this->shipping_status,
            'payment_method_code' => $this->payment_method_code,
            'shipping_method_code' => $this->shipping_method_code,
            'warehouse' => $this->whenLoaded('warehouse', fn () => $this->warehouse ? [
                'id' => $this->warehouse->id,
                'code' => $this->warehouse->code,
                'name' => $this->warehouse->name,
            ] : null),
            'confirmed_at' => optional($this->confirmed_at)?->toIso8601String(),
            'currency_code' => $this->currency_code,
            'total_amount_minor' => $this->total_amount_minor,
            'guest_email' => $this->guest_email,
            'user_id' => $this->user_id,
            'customer_name' => $this->whenLoaded('user', fn () => $this->user?->name),
            'customer_email' => $this->whenLoaded('user', fn () => $this->user?->email) ?? $this->guest_email,
            'items_count' => $itemCount,
            'placed_at' => optional($this->placed_at)?->toIso8601String(),
            'created_at' => optional($this->created_at)?->toIso8601String(),
            'updated_at' => optional($this->updated_at)?->toIso8601String(),
        ];
    }
}
