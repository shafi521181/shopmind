<?php

namespace App\Models;

use App\Enums\CmsWorkflowStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class CmsPage extends Model
{
    use HasFactory;
    use SoftDeletes;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'published_at' => 'datetime',
            'reviewed_at' => 'datetime',
            'scheduled_publish_at' => 'datetime',
            'archived_at' => 'datetime',
            'noindex' => 'boolean',
            'meta' => 'array',
            'published_snapshot' => 'array',
            'lock_version' => 'integer',
        ];
    }

    public function sections(): HasMany
    {
        return $this->hasMany(CmsSection::class)->orderBy('sort_order');
    }

    public function enabledSections(): HasMany
    {
        return $this->sections()->where('is_enabled', true);
    }

    public function publisher(): BelongsTo
    {
        return $this->belongsTo(User::class, 'published_by');
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    public function publicationSchedules(): HasMany
    {
        return $this->hasMany(CmsPublicationSchedule::class, 'schedulable_id')
            ->where('schedulable_type', 'page');
    }

    public function isPubliclyVisible(): bool
    {
        if ($this->status !== 'published' || $this->workflow_status !== CmsWorkflowStatus::Published->value) {
            return false;
        }

        if ($this->published_at === null || $this->published_at->gt(now())) {
            return false;
        }

        if ($this->archived_at !== null && $this->archived_at->lte(now())) {
            return false;
        }

        return true;
    }

    public function bumpLockVersion(): void
    {
        $this->lock_version = ((int) $this->lock_version) + 1;
    }
}
