<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LoyaltyLedgerEntry extends Model
{
    use HasFactory;

    protected $table = 'loyalty_ledger';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'points_delta' => 'integer',
            'points_balance_after' => 'integer',
            'occurred_at' => 'datetime',
            'expires_at' => 'datetime',
            'meta' => 'array',
        ];
    }

    public function account(): BelongsTo
    {
        return $this->belongsTo(LoyaltyAccount::class, 'loyalty_account_id');
    }
}
