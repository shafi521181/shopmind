<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ApprovalPolicy extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'forbid_self_approval' => 'boolean',
            'requires_step_up' => 'boolean',
            'is_active' => 'boolean',
            'resource_scope' => 'array',
        ];
    }

    public function steps(): HasMany
    {
        return $this->hasMany(ApprovalPolicyStep::class)->orderBy('step_order');
    }
}
