<?php

namespace App\Http\Resources\Catalog;

use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Slim staff catalog row — no full variants/specs/gallery payloads.
 *
 * @mixin Product
 */
class AdminProductListResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $defaultVariant = null;
        if ($this->relationLoaded('variants')) {
            $defaultVariant = $this->variants->firstWhere('is_default', true)
                ?? $this->variants->first();
        }

        $thumb = null;
        if ($this->relationLoaded('media')) {
            $media = $this->media->first();
            if ($media) {
                $thumb = [
                    'id' => $media->id,
                    'path' => $media->path,
                    'url' => method_exists($media, 'url') ? $media->url() : ($media->url ?? null),
                    'alt_text' => $media->alt_text,
                ];
            }
        }

        $stockAvailable = null;
        if ($this->relationLoaded('variants') && $defaultVariant && $defaultVariant->relationLoaded('inventoryBalances')) {
            $stockAvailable = (int) $defaultVariant->inventoryBalances->sum(
                fn ($b) => (int) $b->on_hand - (int) $b->reserved
            );
        } elseif (array_key_exists('stock_available', $this->resource->getAttributes())) {
            $stockAvailable = (int) $this->resource->getAttribute('stock_available');
        }

        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'status' => $this->status instanceof \BackedEnum ? $this->status->value : $this->status,
            'sku' => $defaultVariant?->sku,
            'barcode' => $defaultVariant?->barcode,
            'currency_code' => $this->currency_code ?? $defaultVariant?->currency_code ?? 'BDT',
            'default_price_amount_minor' => $this->default_price_amount_minor
                ?? $defaultVariant?->price_amount_minor,
            'compare_at_amount_minor' => $defaultVariant?->compare_at_amount_minor,
            'brand_id' => $this->brand_id,
            'category_id' => $this->category_id,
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
            'thumbnail' => $thumb,
            'stock_available' => $stockAvailable,
            'published_at' => optional($this->published_at)?->toIso8601String(),
            'created_at' => optional($this->created_at)?->toIso8601String(),
            'updated_at' => optional($this->updated_at)?->toIso8601String(),
        ];
    }
}
