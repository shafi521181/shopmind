<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FinanceApproval extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'decided_at' => 'datetime',
            'payload' => 'array',
        ];
    }
}
