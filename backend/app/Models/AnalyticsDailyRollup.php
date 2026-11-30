<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AnalyticsDailyRollup extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'metric_date' => 'date',
            'value_minor_or_count' => 'integer',
            'dimensions' => 'array',
            'computed_at' => 'datetime',
        ];
    }
}
