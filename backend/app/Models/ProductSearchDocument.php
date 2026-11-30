<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProductSearchDocument extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'document_version' => 'integer',
            'source_updated_at' => 'datetime',
            'indexed_at' => 'datetime',
        ];
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
