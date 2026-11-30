<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RewardsLiabilityEntry extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'amount_minor_delta' => 'integer',
            'balance_after_minor' => 'integer',
            'meta' => 'array',
            'occurred_at' => 'datetime',
        ];
    }
}
