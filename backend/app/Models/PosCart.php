<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PosCart extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    /** Transient pricing notices from the last server recalculation (not persisted). */
    public array $pricingWarnings = [];

    protected function casts(): array
    {
        return [
            'subtotal_amount_minor' => 'integer',
            'discount_amount_minor' => 'integer',
            'tax_amount_minor' => 'integer',
            'total_amount_minor' => 'integer',
            'is_offline_origin' => 'boolean',
            'synced_at' => 'datetime',
            'held_at' => 'datetime',
            'coupon_discount_amount_minor' => 'integer',
            'campaign_discount_amount_minor' => 'integer',
            'manual_discount_amount_minor' => 'integer',
            'manual_discount_value' => 'integer',
        ];
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'customer_user_id');
    }

    public function register(): BelongsTo
    {
        return $this->belongsTo(PosRegister::class, 'pos_register_id');
    }

    public function shift(): BelongsTo
    {
        return $this->belongsTo(PosShift::class, 'pos_shift_id');
    }

    public function cashier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cashier_id');
    }

    public function lines(): HasMany
    {
        return $this->hasMany(PosCartLine::class);
    }

    public function sale(): BelongsTo
    {
        return $this->belongsTo(PosSale::class, 'id', 'pos_cart_id');
    }

    public function isOpen(): bool
    {
        return $this->status === 'open';
    }
}
