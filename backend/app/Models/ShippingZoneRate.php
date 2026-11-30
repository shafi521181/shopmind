<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ShippingZoneRate extends Model
{
    protected $fillable = [
        'shipping_zone_id',
        'method_code',
        'amount_minor',
        'enabled',
    ];

    protected function casts(): array
    {
        return [
            'amount_minor' => 'integer',
            'enabled' => 'boolean',
        ];
    }

    public function zone(): BelongsTo
    {
        return $this->belongsTo(ShippingZone::class, 'shipping_zone_id');
    }
}
