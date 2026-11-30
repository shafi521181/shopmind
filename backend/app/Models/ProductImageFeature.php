<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProductImageFeature extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'vector' => 'array',
            'dimensions' => 'integer',
            'indexed_at' => 'datetime',
        ];
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function media(): BelongsTo
    {
        return $this->belongsTo(ProductMedia::class, 'product_media_id');
    }
}
