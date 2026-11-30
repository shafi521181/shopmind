<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CmsSection extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'content' => 'array',
            'visibility' => 'array',
            'layout' => 'array',
            'style' => 'array',
            'data_source' => 'array',
            'is_homepage' => 'boolean',
            'is_enabled' => 'boolean',
            'schema_version' => 'integer',
        ];
    }

    public function page(): BelongsTo
    {
        return $this->belongsTo(CmsPage::class, 'cms_page_id');
    }

    public function globalSection(): BelongsTo
    {
        return $this->belongsTo(CmsGlobalSection::class, 'global_section_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    /**
     * Content configuration alias (Phase 20 column name remains `content`).
     *
     * @return array<string, mixed>
     */
    public function contentConfiguration(): array
    {
        return $this->content ?? [];
    }

    public function isVisibleOnDesktop(): bool
    {
        return (bool) (($this->visibility ?? [])['desktop'] ?? true);
    }

    public function isVisibleOnMobile(): bool
    {
        return (bool) (($this->visibility ?? [])['mobile'] ?? true);
    }

    public function scopeEnabled(Builder $query): Builder
    {
        return $query->where('is_enabled', true);
    }

    public function scopeForDevice(Builder $query, string $device): Builder
    {
        $device = $device === 'mobile' ? 'mobile' : 'desktop';

        return $query->where(function (Builder $q) use ($device) {
            $q->whereNull('visibility')
                ->orWhere("visibility->{$device}", true)
                ->orWhere("visibility->{$device}", 1)
                ->orWhere("visibility->{$device}", 'true');
        });
    }
}
