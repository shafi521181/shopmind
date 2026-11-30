<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CustomerSegment extends Model
{
    use HasFactory;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'rules' => 'array',
            'is_dynamic' => 'boolean',
            'is_active' => 'boolean',
            'last_evaluated_at' => 'datetime',
        ];
    }

    public function members(): HasMany
    {
        return $this->hasMany(CustomerSegmentMember::class);
    }
}
