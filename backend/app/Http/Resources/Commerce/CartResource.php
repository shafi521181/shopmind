<?php

namespace App\Http\Resources\Commerce;

use App\Services\Commerce\CartPricingService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Cart */
class CartResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $pricing = app(CartPricingService::class)->recalculate($this->resource);
        $this->resource->loadMissing(['items.variant.product.media']);

        return [
            'cart_token' => $this->cart_token,
            'status' => $this->status instanceof \BackedEnum ? $this->status->value : $this->status,
            'currency_code' => $this->currency_code,
            'coupon_code' => $this->coupon_code,
            'warehouse_id' => $this->warehouse_id,
            'expires_at' => optional($this->expires_at)?->toIso8601String(),
            'items' => $this->whenLoaded('items', fn () => $this->items->map(function ($item) {
                $product = $item->variant?->product;
                $media = $product?->media?->firstWhere('is_primary', true) ?? $product?->media?->first();

                return [
                    'id' => $item->id,
                    'product_variant_id' => $item->product_variant_id,
                    'sku' => $item->variant?->sku,
                    'name' => $item->variant?->name,
                    'product_name' => $product?->name,
                    'product_slug' => $product?->slug,
                    'image_url' => $media?->url(),
                    'image_alt' => $media?->alt_text,
                    'quantity' => $item->quantity,
                    'unit_price_amount_minor' => $item->unit_price_amount_minor,
                    'line_total_amount_minor' => $item->lineTotalMinor(),
                ];
            })->values()),
            'totals' => [
                'subtotal_amount_minor' => $pricing['subtotal_amount_minor'],
                'discount_amount_minor' => $pricing['discount_amount_minor'],
                'shipping_amount_minor' => $pricing['shipping_amount_minor'],
                'tax_amount_minor' => $pricing['tax_amount_minor'],
                'total_amount_minor' => $pricing['total_amount_minor'],
                'currency_code' => $pricing['currency_code'],
            ],
            'warnings' => $pricing['warnings'],
        ];
    }
}
