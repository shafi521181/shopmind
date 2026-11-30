<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

class CmsMediaUsage extends Model
{
    protected $guarded = ['id'];

    public function asset(): BelongsTo
    {
        return $this->belongsTo(CmsMediaAsset::class, 'cms_media_asset_id');
    }

    public function usable(): MorphTo
    {
        return $this->morphTo();
    }
}
