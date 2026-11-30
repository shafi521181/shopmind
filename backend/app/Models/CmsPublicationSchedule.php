<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CmsPublicationSchedule extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'scheduled_for' => 'datetime',
            'processed_at' => 'datetime',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function resolveSchedulable(): CmsPage|CmsArticle|null
    {
        return match ($this->schedulable_type) {
            'page' => CmsPage::query()->find($this->schedulable_id),
            'article' => CmsArticle::query()->find($this->schedulable_id),
            default => null,
        };
    }
}
