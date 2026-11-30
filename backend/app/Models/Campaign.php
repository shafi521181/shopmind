<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Campaign extends Model
{
    use HasFactory;
    use SoftDeletes;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'approved_at' => 'datetime',
            'is_flash_sale' => 'boolean',
            'allow_coupon_stacking' => 'boolean',
            'eligibility' => 'array',
            'meta' => 'array',
        ];
    }

    public function rules(): HasMany
    {
        return $this->hasMany(PromotionRule::class);
    }

    public function coupons(): HasMany
    {
        return $this->hasMany(Coupon::class);
    }

    public function isLive(): bool
    {
        if (! in_array($this->status, ['active', 'scheduled'], true)) {
            return false;
        }
        if ($this->workflow_status !== 'approved' && $this->workflow_status !== 'published') {
            // allow active status with approved workflow
            if ($this->status !== 'active') {
                return false;
            }
        }
        if ($this->starts_at && $this->starts_at->isFuture()) {
            return false;
        }
        if ($this->ends_at && $this->ends_at->isPast()) {
            return false;
        }

        return $this->status === 'active';
    }
}
