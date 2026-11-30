<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class InventoryBalance extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'on_hand' => 'integer',
            'reserved' => 'integer',
            'damaged' => 'integer',
            'quarantine' => 'integer',
            'blocked' => 'integer',
            'incoming' => 'integer',
            'reorder_point' => 'integer',
            'reorder_quantity' => 'integer',
        ];
    }

    /**
     * Available-to-sell: physical sellable stock not reserved / damaged / quarantine / blocked.
     * Incoming PO qty is never sellable.
     */
    public function available(): int
    {
        return max(0, $this->on_hand - $this->reserved - $this->damaged - $this->quarantine - $this->blocked);
    }

    /**
     * @return array{on_hand: int, reserved: int, damaged: int, quarantine: int, blocked: int, incoming: int, available_to_sell: int}
     */
    public function classificationSnapshot(): array
    {
        return [
            'on_hand' => (int) $this->on_hand,
            'reserved' => (int) $this->reserved,
            'damaged' => (int) $this->damaged,
            'quarantine' => (int) $this->quarantine,
            'blocked' => (int) $this->blocked,
            'incoming' => (int) $this->incoming,
            'available_to_sell' => $this->available(),
        ];
    }

    public function warehouse(): BelongsTo
    {
        return $this->belongsTo(Warehouse::class);
    }

    public function bin(): BelongsTo
    {
        return $this->belongsTo(WarehouseBin::class, 'warehouse_bin_id');
    }

    public function variant(): BelongsTo
    {
        return $this->belongsTo(ProductVariant::class, 'product_variant_id');
    }

    public function reservations(): HasMany
    {
        return $this->hasMany(InventoryReservation::class);
    }
}
