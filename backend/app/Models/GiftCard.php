<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class GiftCard extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'initial_amount_minor' => 'integer',
            'balance_amount_minor' => 'integer',
            'expires_at' => 'datetime',
            'meta' => 'array',
        ];
    }

    public function recipient(): BelongsTo
    {
        return $this->belongsTo(User::class, 'issued_to_user_id');
    }

    public function ledger(): HasMany
    {
        return $this->hasMany(GiftCardLedgerEntry::class);
    }

    public function isRedeemable(): bool
    {
        if ($this->status !== 'active') {
            return false;
        }
        if ($this->balance_amount_minor < 1) {
            return false;
        }
        if ($this->expires_at && $this->expires_at->isPast()) {
            return false;
        }

        return true;
    }
}
