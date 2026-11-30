<?php

namespace App\Http\Resources\Catalog;

use App\Models\Product;
use App\Support\PricePresenter;
use App\Support\StockStatus;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Product */
class ProductDetailResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $default = $this->defaultVariant();
        $priceMinor = (int) ($default?->price_amount_minor ?? $this->default_price_amount_minor ?? 0);
        $compare = $default?->compare_at_amount_minor !== null ? (int) $default->compare_at_amount_minor : null;

        $stockLoaded = $this->relationLoaded('variants')
            && $this->variants->every(fn ($v) => $v->relationLoaded('inventoryBalances'));
        if ($this->relationLoaded('variants')) {
            $this->variants->each(fn ($v) => $v->setRelation('product', $this->resource));
        }

        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'summary' => $this->summary,
            'description' => $this->description,
            'is_featured' => $this->is_featured,
            'tags' => $this->tags ?? [],
            'seo' => [
                'title' => $this->seo_title,
                'description' => $this->seo_description,
                'keywords' => $this->seo_keywords,
                'canonical_url' => $this->canonical_url,
                'og_image_path' => $this->og_image_path,
            ],
            'shipping' => [
                'package_weight_grams' => $this->package_weight_grams,
                'length_mm' => $this->length_mm,
                'width_mm' => $this->width_mm,
                'height_mm' => $this->height_mm,
                'shipping_class' => $this->shipping_class,
                'is_fragile' => (bool) ($this->is_fragile ?? false),
                'warranty_months' => $this->warranty_months,
                'warranty_text' => $this->warranty_text,
            ],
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
                $this->low_stock_threshold,
            )),
            'variants' => ProductVariantResource::collection($this->whenLoaded('variants')),
            'media' => ProductMediaResource::collection($this->whenLoaded('media')),
            'specifications' => $this->whenLoaded('specifications', fn () => $this->specifications->map(fn ($s) => [
                'group_name' => $s->group_name,
                'label' => $s->label,
                'value' => $s->value,
                'sort_order' => $s->sort_order,
            ])->values()),
            'attributes' => $this->whenLoaded('attributeValues', fn () => $this->attributeValues->map(fn ($v) => [
                'code' => $v->attribute?->code,
                'name' => $v->attribute?->name,
                'value' => $v->option?->label ?? $v->value_text,
                'value_translations' => $v->option?->label_translations,
                'option_value' => $v->option?->value,
                'product_variant_id' => $v->product_variant_id,
            ])->values()),
            'related_product_ids' => $this->whenLoaded('relations', fn () => $this->relations
                ->where('relation_type', 'related')
                ->pluck('related_product_id')
                ->values()),
            'upsell_product_ids' => $this->whenLoaded('relations', fn () => $this->relations
                ->where('relation_type', 'upsell')
                ->pluck('related_product_id')
                ->values()),
            'cross_sell_product_ids' => $this->whenLoaded('relations', fn () => $this->relations
                ->where('relation_type', 'cross_sell')
                ->pluck('related_product_id')
                ->values()),
            'published_at' => optional($this->published_at)?->toIso8601String(),
        ];
    }
}
