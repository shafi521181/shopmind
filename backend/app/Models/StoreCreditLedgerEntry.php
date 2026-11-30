<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StoreCreditLedgerEntry extends Model
{
    use HasFactory;

    protected $table = 'store_credit_ledger';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'amount_minor_delta' => 'integer',
            'balance_after_minor' => 'integer',
            'occurred_at' => 'datetime',
            'expires_at' => 'datetime',
            'meta' => 'array',
        ];
    }

    public function account(): BelongsTo
    {
        return $this->belongsTo(StoreCreditAccount::class, 'store_credit_account_id');
    }
}
