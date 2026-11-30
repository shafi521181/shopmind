<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Storage;

class CmsMediaAsset extends Model
{
    use SoftDeletes;

    protected $guarded = ['id'];

    /** @var list<string> */
    protected $appends = ['url'];

    protected function casts(): array
    {
        return [
            'focal_point' => 'array',
            'meta' => 'array',
        ];
    }

    public function getUrlAttribute(): ?string
    {
        if (! $this->path) {
            return null;
        }

        return Storage::disk($this->disk ?: 'public')->url($this->path);
    }

    public function usages(): HasMany
    {
        return $this->hasMany(CmsMediaUsage::class);
    }

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }
}
