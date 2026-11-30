<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TrackingDeliveryLog extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'payload_sanitized' => 'array',
            'response_sanitized' => 'array',
            'sent_at' => 'datetime',
            'attempt_count' => 'integer',
        ];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}
