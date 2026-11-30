<?php

namespace App\Http\Resources\Catalog;

use App\Models\ProductVariant;
use App\Support\PricePresenter;
use App\Support\StockStatus;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin ProductVariant */
class ProductVariantResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $isStaff = $request->user()?->isStaff() === true;
        $price = PricePresenter::present(
            (int) $this->price_amount_minor,
            (string) $this->currency_code,
            $this->compare_at_amount_minor !== null ? (int) $this->compare_at_amount_minor : null,
        );

        $margin = null;
        if ($isStaff && $this->cost_amount_minor !== null && (int) $this->price_amount_minor > 0) {
            $margin = round(
                (((int) $this->price_amount_minor - (int) $this->cost_amount_minor) / (int) $this->price_amount_minor) * 100,
                2,
            );
        }

        return [
            'id' => $this->id,
            'sku' => $this->sku,
            'barcode' => $this->when($isStaff, $this->barcode),
            'name' => $this->name,
            'status' => $this->status instanceof \BackedEnum ? $this->status->value : $this->status,
            'is_default' => $this->is_default,
            'weight_grams' => $this->weight_grams,
            'package_weight_grams' => $this->package_weight_grams,
            'length_mm' => $this->length_mm,
            'width_mm' => $this->width_mm,
            'height_mm' => $this->height_mm,
            'price_amount_minor' => (int) $this->price_amount_minor,
            'compare_at_amount_minor' => $this->compare_at_amount_minor !== null ? (int) $this->compare_at_amount_minor : null,
            'cost_amount_minor' => $this->when($isStaff, $this->cost_amount_minor !== null ? (int) $this->cost_amount_minor : null),
            'profit_margin_percent' => $this->when($isStaff, $margin),
            'currency_code' => $this->currency_code,
            'sale_starts_at' => optional($this->sale_starts_at)?->toIso8601String(),
            'sale_ends_at' => optional($this->sale_ends_at)?->toIso8601String(),
            'price' => $price,
            // Only present when PublicProductController attaches eligible buyer pricing.
            'b2b_pricing' => $this->when(
                is_array($this->resource->getAttribute('b2b_pricing')),
                fn () => $this->resource->getAttribute('b2b_pricing'),
            ),
            'stock_available' => $this->when(
                $isStaff && $this->relationLoaded('inventoryBalances'),
                fn () => (int) $this->inventoryBalances->sum(fn ($b) => (int) $b->on_hand - (int) $b->reserved),
            ),
            'availability' => $this->when(
                $this->relationLoaded('inventoryBalances'),
                fn () => StockStatus::forQuantity(
                    StockStatus::variantAvailable($this->resource),
                    $this->relationLoaded('product') ? $this->product?->low_stock_threshold : null,
                ),
            ),
        ];
    }
}
