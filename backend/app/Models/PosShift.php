<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PosShift extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'opening_float_amount_minor' => 'integer',
            'closing_cash_amount_minor' => 'integer',
            'expected_cash_amount_minor' => 'integer',
            'counted_cash_amount_minor' => 'integer',
            'cash_variance_amount_minor' => 'integer',
            'opened_at' => 'datetime',
            'closed_at' => 'datetime',
            'meta' => 'array',
        ];
    }

    public function register(): BelongsTo
    {
        return $this->belongsTo(PosRegister::class, 'pos_register_id');
    }

    public function opener(): BelongsTo
    {
        return $this->belongsTo(User::class, 'opened_by');
    }

    public function closer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'closed_by');
    }

    public function sales(): HasMany
    {
        return $this->hasMany(PosSale::class);
    }

    public function carts(): HasMany
    {
        return $this->hasMany(PosCart::class);
    }

    public function isOpen(): bool
    {
        return $this->status === 'open';
    }
}
