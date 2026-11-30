<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrderItem extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'quantity' => 'integer',
            'quantity_allocated' => 'integer',
            'quantity_shipped' => 'integer',
            'quantity_cancelled' => 'integer',
            'unit_price_amount_minor' => 'integer',
            'line_total_amount_minor' => 'integer',
        ];
    }

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    public function variant(): BelongsTo
    {
        return $this->belongsTo(ProductVariant::class, 'product_variant_id');
    }

    public function reservation(): BelongsTo
    {
        return $this->belongsTo(InventoryReservation::class, 'inventory_reservation_id');
    }

    public function quantityOpenToFulfill(): int
    {
        return max(0, $this->quantity - $this->quantity_shipped - $this->quantity_cancelled);
    }

    public function quantityOpenToAllocate(): int
    {
        return max(0, $this->quantity - $this->quantity_allocated - $this->quantity_cancelled);
    }
}
