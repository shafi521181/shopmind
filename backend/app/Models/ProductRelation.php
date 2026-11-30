<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProductRelation extends Model
{
    protected $guarded = ['id'];

    public const TYPE_RELATED = 'related';

    public const TYPE_UPSELL = 'upsell';

    public const TYPE_CROSS_SELL = 'cross_sell';

    public const TYPES = [
        self::TYPE_RELATED,
        self::TYPE_UPSELL,
        self::TYPE_CROSS_SELL,
    ];

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function relatedProduct(): BelongsTo
    {
        return $this->belongsTo(Product::class, 'related_product_id');
    }
}
