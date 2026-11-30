<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CmsGlobalSection extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'content' => 'array',
            'layout' => 'array',
            'style' => 'array',
            'data_source' => 'array',
            'visibility' => 'array',
            'published_content' => 'array',
            'published_layout' => 'array',
            'published_style' => 'array',
            'published_data_source' => 'array',
            'published_visibility' => 'array',
            'published_at' => 'datetime',
            'is_enabled' => 'boolean',
        ];
    }

    public function pageSections(): HasMany
    {
        return $this->hasMany(CmsSection::class, 'global_section_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    public function publisher(): BelongsTo
    {
        return $this->belongsTo(User::class, 'published_by');
    }
}
