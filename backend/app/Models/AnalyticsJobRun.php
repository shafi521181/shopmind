<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AnalyticsJobRun extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'target_date' => 'date',
            'meta' => 'array',
            'started_at' => 'datetime',
            'finished_at' => 'datetime',
        ];
    }
}
