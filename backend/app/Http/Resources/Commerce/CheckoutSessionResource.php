<?php

namespace App\Http\Resources\Commerce;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\CheckoutSession */
class CheckoutSessionResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'checkout_token' => $this->checkout_token,
            'idempotency_key' => $this->idempotency_key,
            'status' => $this->status instanceof \BackedEnum ? $this->status->value : $this->status,
            'email' => $this->email,
            'phone' => $this->phone,
            'shipping_method_code' => $this->shipping_method_code,
            'payment_method_code' => $this->payment_method_code,
            'coupon_code' => $this->coupon_code,
            'shipping_address' => $this->shipping_address_snapshot,
            'totals' => [
                'subtotal_amount_minor' => $this->subtotal_amount_minor,
                'discount_amount_minor' => $this->discount_amount_minor,
                'shipping_amount_minor' => $this->shipping_amount_minor,
                'tax_amount_minor' => $this->tax_amount_minor,
                'total_amount_minor' => $this->total_amount_minor,
                'currency_code' => $this->currency_code,
            ],
            'order_id' => $this->order_id,
            'expires_at' => optional($this->expires_at)?->toIso8601String(),
            'snapshot' => $this->snapshot,
        ];
    }
}
