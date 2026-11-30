<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PaymentSettlement extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'gross_amount_minor' => 'integer',
            'fee_amount_minor' => 'integer',
            'net_amount_minor' => 'integer',
            'settlement_date' => 'date',
            'imported_at' => 'datetime',
            'payload' => 'array',
        ];
    }

    public function lines(): HasMany
    {
        return $this->hasMany(PaymentSettlementLine::class);
    }
}
