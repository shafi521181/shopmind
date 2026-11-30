<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StaffMfaFactor extends Model
{
    protected $guarded = ['id'];

    protected $hidden = ['secret_encrypted', 'recovery_codes_hashed'];

    protected function casts(): array
    {
        return [
            'recovery_codes_hashed' => 'array',
            'is_active' => 'boolean',
            'confirmed_at' => 'datetime',
            'last_used_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
