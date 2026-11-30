<?php

namespace App\Http\Resources\Catalog;

use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

/** @mixin Product */
class AdminProductResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'status' => $this->status instanceof \BackedEnum ? $this->status->value : $this->status,
            'product_type' => $this->product_type ?? 'simple',
            'visibility' => $this->visibility ?? 'catalog',
            'summary' => $this->summary,
            'description' => $this->description,
            'seo_title' => $this->seo_title,
            'seo_description' => $this->seo_description,
            'seo_keywords' => $this->seo_keywords,
            'tags' => $this->tags ?? [],
            'canonical_url' => $this->canonical_url,
            'og_image_path' => $this->og_image_path,
            'og_image_url' => $this->og_image_path
                ? Storage::disk('public')->url($this->og_image_path)
                : null,
            'search_visibility' => (bool) ($this->search_visibility ?? true),
            'is_featured' => $this->is_featured,
            'currency_code' => $this->currency_code,
            'tax_class' => $this->tax_class,
            'shipping_class' => $this->shipping_class,
            'package_weight_grams' => $this->package_weight_grams,
            'length_mm' => $this->length_mm,
            'width_mm' => $this->width_mm,
            'height_mm' => $this->height_mm,
            'is_fragile' => (bool) ($this->is_fragile ?? false),
            'warranty_months' => $this->warranty_months,
            'warranty_text' => $this->warranty_text,
            'low_stock_threshold' => $this->low_stock_threshold,
            'default_price_amount_minor' => $this->default_price_amount_minor,
            'brand_id' => $this->brand_id,
            'category_id' => $this->category_id,
            'brand' => $this->whenLoaded('brand'),
            'category' => $this->whenLoaded('category'),
            'additional_categories' => $this->whenLoaded('additionalCategories', fn () => $this->additionalCategories->map(fn ($c) => [
                'id' => $c->id,
                'name' => $c->name,
                'slug' => $c->slug,
            ])->values()),
            'additional_category_ids' => $this->whenLoaded('additionalCategories', fn () => $this->additionalCategories->pluck('id')->values()),
            'variants' => ProductVariantResource::collection($this->whenLoaded('variants')),
            'media' => ProductMediaResource::collection($this->whenLoaded('media')),
            'specifications' => $this->whenLoaded('specifications'),
            'attribute_values' => $this->whenLoaded('attributeValues'),
            'relations' => $this->whenLoaded('relations', fn () => $this->relations->map(fn ($r) => [
                'id' => $r->id,
                'relation_type' => $r->relation_type,
                'related_product_id' => $r->related_product_id,
                'sort_order' => $r->sort_order,
                'related_product' => $r->relationLoaded('relatedProduct') && $r->relatedProduct ? [
                    'id' => $r->relatedProduct->id,
                    'name' => $r->relatedProduct->name,
                    'slug' => $r->relatedProduct->slug,
                    'status' => $r->relatedProduct->status instanceof \BackedEnum
                        ? $r->relatedProduct->status->value
                        : $r->relatedProduct->status,
                ] : null,
            ])->values()),
            'ai_description_draft' => $this->ai_description_draft,
            'ai_seo_draft' => $this->ai_seo_draft,
            'ai_content_status' => $this->ai_content_status ?? 'none',
            'ai_recommendation_eligible' => (bool) ($this->ai_recommendation_eligible ?? true),
            'published_at' => optional($this->published_at)?->toIso8601String(),
            'created_at' => optional($this->created_at)?->toIso8601String(),
            'updated_at' => optional($this->updated_at)?->toIso8601String(),
            'storefront_preview_path' => '/products/'.$this->slug,
        ];
    }
}
