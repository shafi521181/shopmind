<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class GiftCardLedgerEntry extends Model
{
    use HasFactory;

    protected $table = 'gift_card_ledger';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'amount_minor_delta' => 'integer',
            'balance_after_minor' => 'integer',
            'occurred_at' => 'datetime',
        ];
    }

    public function giftCard(): BelongsTo
    {
        return $this->belongsTo(GiftCard::class);
    }
}
