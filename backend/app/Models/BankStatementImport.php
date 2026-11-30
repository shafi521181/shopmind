<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class BankStatementImport extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'statement_from' => 'date',
            'statement_to' => 'date',
            'imported_at' => 'datetime',
            'meta' => 'array',
        ];
    }

    public function lines(): HasMany
    {
        return $this->hasMany(BankStatementLine::class);
    }
}
