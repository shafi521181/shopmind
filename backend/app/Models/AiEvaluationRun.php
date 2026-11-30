<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AiEvaluationRun extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'details' => 'array',
            'grounding_pass_rate' => 'float',
            'retrieval_hit_rate' => 'float',
            'ran_at' => 'datetime',
        ];
    }
}
