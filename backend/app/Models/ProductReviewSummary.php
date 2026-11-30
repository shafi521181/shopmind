<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProductReviewSummary extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'positives' => 'array',
            'complaints' => 'array',
            'is_ai_generated' => 'boolean',
            'average_rating' => 'float',
            'source_review_count' => 'integer',
            'generated_at' => 'datetime',
        ];
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
