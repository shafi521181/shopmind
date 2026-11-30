<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ExchangeRate extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'effective_at' => 'datetime',
            'fetched_at' => 'datetime',
            'expires_at' => 'datetime',
            'is_mock' => 'boolean',
            'meta' => 'array',
        ];
    }

    public function isFresh(?\DateTimeInterface $now = null): bool
    {
        if ($this->expires_at === null) {
            return true;
        }

        return $this->expires_at->greaterThan($now ?? now());
    }
}
