<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ShippingZone extends Model
{
    protected $fillable = [
        'code',
        'name',
        'match_type',
        'match_value',
        'priority',
        'enabled',
    ];

    protected function casts(): array
    {
        return [
            'enabled' => 'boolean',
            'priority' => 'integer',
        ];
    }

    public function rates(): HasMany
    {
        return $this->hasMany(ShippingZoneRate::class);
    }
}
