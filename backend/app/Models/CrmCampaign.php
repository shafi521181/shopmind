<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class CrmCampaign extends Model
{
    use SoftDeletes;

    public const STATUSES = ['draft', 'scheduled', 'sending', 'paused', 'completed', 'failed'];

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'scheduled_at' => 'datetime',
            'started_at' => 'datetime',
            'completed_at' => 'datetime',
            'paused_at' => 'datetime',
            'meta' => 'array',
        ];
    }

    public function segment(): BelongsTo
    {
        return $this->belongsTo(CustomerSegment::class, 'customer_segment_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function recipients(): HasMany
    {
        return $this->hasMany(CrmCampaignRecipient::class);
    }

    public function refreshDeliveryCounts(): void
    {
        $this->queued_count = $this->recipients()->whereIn('status', ['queued', 'pending'])->count();
        $this->sent_count = $this->recipients()->where('status', 'sent')->count();
        $this->failed_count = $this->recipients()->where('status', 'failed')->count();
        $this->suppressed_count = $this->recipients()->where('status', 'suppressed')->count();
        $this->save();
    }
}
