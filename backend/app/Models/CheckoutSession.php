<?php

namespace App\Models;

use App\Enums\CheckoutStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CheckoutSession extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'status' => CheckoutStatus::class,
            'snapshot' => 'array',
            'shipping_address_snapshot' => 'array',
            'billing_address_snapshot' => 'array',
            'expires_at' => 'datetime',
            'subtotal_amount_minor' => 'integer',
            'shipping_amount_minor' => 'integer',
            'discount_amount_minor' => 'integer',
            'tax_amount_minor' => 'integer',
            'total_amount_minor' => 'integer',
        ];
    }

    public function cart(): BelongsTo
    {
        return $this->belongsTo(Cart::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function isSubmittable(): bool
    {
        return $this->status === CheckoutStatus::Pending
            && ($this->expires_at === null || $this->expires_at->isFuture())
            && $this->order_id === null;
    }
}
