<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DemandForecast extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'horizon_days' => 'integer',
            'input_window_days' => 'integer',
            'input_window_start' => 'date',
            'input_window_end' => 'date',
            'eligible_units' => 'integer',
            'selling_days_with_demand' => 'integer',
            'avg_daily_demand' => 'float',
            'estimated_demand' => 'integer',
            'available_stock' => 'integer',
            'reserved_stock' => 'integer',
            'incoming_stock' => 'integer',
            'coverage_days' => 'float',
            'suggested_reorder_qty' => 'integer',
            'lead_time_days' => 'integer',
            'accuracy_mape' => 'float',
            'advisory_only' => 'boolean',
            'generated_at' => 'datetime',
        ];
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function variant(): BelongsTo
    {
        return $this->belongsTo(ProductVariant::class, 'product_variant_id');
    }

    public function warehouse(): BelongsTo
    {
        return $this->belongsTo(Warehouse::class);
    }
}
