<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ReconciliationRecord extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'payload' => 'array',
            'reconciled_at' => 'datetime',
            'expected_amount_minor' => 'integer',
            'actual_amount_minor' => 'integer',
            'variance_amount_minor' => 'integer',
        ];
    }

    public function period(): BelongsTo
    {
        return $this->belongsTo(FinancePeriod::class, 'finance_period_id');
    }

    public function exceptions(): HasMany
    {
        return $this->hasMany(ReconciliationException::class);
    }
}
