<?php

namespace App\Http\Resources\Catalog;

use App\Models\Product;
use App\Support\PricePresenter;
use App\Support\StockStatus;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Product */
class ProductCardResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $primaryMedia = $this->relationLoaded('media')
            ? ($this->media->firstWhere('is_primary', true) ?? $this->media->first())
            : null;

        $priceMinor = (int) ($this->default_price_amount_minor ?? 0);
        $compare = null;
        $default = null;
        if ($this->relationLoaded('variants')) {
            $default = $this->variants->firstWhere('is_default', true) ?? $this->variants->first();
            if ($default) {
                $priceMinor = (int) $default->price_amount_minor;
                $compare = $default->compare_at_amount_minor !== null ? (int) $default->compare_at_amount_minor : null;
            }
        }

        $stockLoaded = $this->relationLoaded('variants')
            && $this->variants->every(fn ($v) => $v->relationLoaded('inventoryBalances'));
        $threshold = $this->low_stock_threshold;

        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'summary' => $this->summary,
            'is_featured' => $this->is_featured,
            'brand' => $this->whenLoaded('brand', fn () => $this->brand ? [
                'id' => $this->brand->id,
                'name' => $this->brand->name,
                'slug' => $this->brand->slug,
            ] : null),
            'category' => $this->whenLoaded('category', fn () => $this->category ? [
                'id' => $this->category->id,
                'name' => $this->category->name,
                'slug' => $this->category->slug,
            ] : null),
            'price' => PricePresenter::present($priceMinor, (string) $this->currency_code, $compare),
            'availability' => $this->when($stockLoaded, fn () => StockStatus::forQuantity(
                (int) $this->variants->sum(fn ($v) => StockStatus::variantAvailable($v)),
                $threshold,
            )),
            'variant_count' => $this->when($this->relationLoaded('variants'), fn () => $this->variants->count()),
            'default_variant' => $this->when($this->relationLoaded('variants'), fn () => $default ? [
                'id' => $default->id,
                'sku' => $default->sku,
                'name' => $default->name,
                'availability' => $stockLoaded
                    ? StockStatus::forQuantity(StockStatus::variantAvailable($default), $threshold)
                    : null,
            ] : null),
            'primary_image' => $primaryMedia ? new ProductMediaResource($primaryMedia) : null,
            'published_at' => optional($this->published_at)?->toIso8601String(),
        ];
    }
}
