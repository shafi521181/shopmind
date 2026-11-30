<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CodRemittance extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'gross_amount_minor' => 'integer',
            'fee_amount_minor' => 'integer',
            'net_amount_minor' => 'integer',
            'remittance_date' => 'date',
            'reconciled_at' => 'datetime',
            'meta' => 'array',
        ];
    }

    public function items(): HasMany
    {
        return $this->hasMany(CodRemittanceItem::class);
    }
}
