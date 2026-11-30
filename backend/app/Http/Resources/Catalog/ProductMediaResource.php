<?php

namespace App\Http\Resources\Catalog;

use App\Models\ProductMedia;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin ProductMedia */
class ProductMediaResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'product_id' => $this->product_id,
            'url' => $this->url(),
            'path' => $this->path,
            'original_filename' => $this->original_filename,
            'mime' => $this->mime,
            'size_bytes' => $this->size_bytes,
            'width' => $this->width,
            'height' => $this->height,
            'alt_text' => $this->alt_text,
            'kind' => $this->kind,
            'sort_order' => $this->sort_order,
            'is_primary' => $this->is_primary,
            'product_variant_id' => $this->product_variant_id,
            'product' => $this->whenLoaded('product', fn () => $this->product ? [
                'id' => $this->product->id,
                'name' => $this->product->name,
                'slug' => $this->product->slug,
                'status' => $this->product->status instanceof \BackedEnum ? $this->product->status->value : $this->product->status,
            ] : null),
            'created_at' => optional($this->created_at)?->toIso8601String(),
        ];
    }
}
