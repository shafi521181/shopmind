<?php

namespace App\Models;

use App\Enums\FulfillmentStatus;
use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\ShippingStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Order extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected $hidden = ['guest_access_token_hash'];

    /** Plaintext token returned once at guest checkout. Never persisted. */
    public ?string $issuedGuestAccessToken = null;

    protected function casts(): array
    {
        return [
            'status' => OrderStatus::class,
            'payment_status' => PaymentStatus::class,
            'fulfillment_status' => FulfillmentStatus::class,
            'shipping_status' => ShippingStatus::class,
            'shipping_address_snapshot' => 'array',
            'billing_address_snapshot' => 'array',
            'subtotal_amount_minor' => 'integer',
            'shipping_amount_minor' => 'integer',
            'discount_amount_minor' => 'integer',
            'tax_amount_minor' => 'integer',
            'total_amount_minor' => 'integer',
            'placed_at' => 'datetime',
            'confirmed_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'guest_access_token_expires_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class);
    }

    public function quotation(): BelongsTo
    {
        return $this->belongsTo(Quotation::class);
    }

    public function warehouse(): BelongsTo
    {
        return $this->belongsTo(Warehouse::class);
    }

    public function checkoutSession(): BelongsTo
    {
        return $this->belongsTo(CheckoutSession::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function statusHistories(): HasMany
    {
        return $this->hasMany(OrderStatusHistory::class);
    }

    public function paymentAttempts(): HasMany
    {
        return $this->hasMany(PaymentAttempt::class);
    }

    public function shipments(): HasMany
    {
        return $this->hasMany(Shipment::class);
    }

    public function allocations(): HasMany
    {
        return $this->hasMany(FulfillmentAllocation::class);
    }

    public function pickTasks(): HasMany
    {
        return $this->hasMany(PickTask::class);
    }

    public function returns(): HasMany
    {
        return $this->hasMany(ProductReturn::class);
    }

    public function notes(): HasMany
    {
        return $this->hasMany(OrderNote::class)->latest('id');
    }

    public function fraudAssessment(): HasOne
    {
        return $this->hasOne(OrderFraudAssessment::class);
    }

    public function invoices(): HasMany
    {
        return $this->hasMany(Invoice::class);
    }

    public function codCollections(): HasMany
    {
        return $this->hasMany(CodCollection::class);
    }

    public function isCancellable(): bool
    {
        if ($this->status === OrderStatus::Cancelled) {
            return false;
        }

        $paymentOk = in_array($this->payment_status, [PaymentStatus::Pending, PaymentStatus::Failed], true);
        $fulfillmentOk = in_array($this->fulfillment_status, [FulfillmentStatus::Unfulfilled, FulfillmentStatus::Cancelled], true);

        return $paymentOk && $fulfillmentOk && $this->status === OrderStatus::Placed;
    }
}
