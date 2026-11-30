<?php

namespace App\Models;

use App\Enums\StaffRole;
use App\Enums\UserStatus;
use App\Enums\UserType;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Str;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'type',
        'status',
        'staff_role',
        'name',
        'email',
        'phone',
        'password',
        'phone_verified_at',
        'email_verified_at',
        'last_login_at',
        'suspended_at',
        'suspension_reason',
        'session_version',
    ];

    /**
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
        'suspension_reason',
        'session_version',
    ];

    protected function casts(): array
    {
        return [
            'type' => UserType::class,
            'status' => UserStatus::class,
            'staff_role' => StaffRole::class,
            'email_verified_at' => 'datetime',
            'phone_verified_at' => 'datetime',
            'last_login_at' => 'datetime',
            'suspended_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function isCustomer(): bool
    {
        return $this->type === UserType::Customer;
    }

    public function isStaff(): bool
    {
        return $this->type === UserType::Staff;
    }

    public function isActive(): bool
    {
        return $this->status === UserStatus::Active;
    }

    public function isSuspended(): bool
    {
        return $this->status === UserStatus::Suspended;
    }

    public function canAuthenticate(): bool
    {
        return $this->status->allowsAuthentication() && ! $this->isSuspended();
    }

    public function hasPermission(string $permission): bool
    {
        if (! $this->isStaff() || ! $this->isActive() || $this->staff_role === null) {
            return false;
        }

        if (in_array($permission, $this->staff_role->permissions(), true)) {
            return true;
        }

        $roles = $this->relationLoaded('roles') ? $this->roles : $this->roles()->with('permissions:id,slug')->get();

        foreach ($roles as $role) {
            if ($role->permissions->contains('slug', $permission)) {
                return true;
            }
        }

        return false;
    }

    /**
     * @return list<string>
     */
    public function effectivePermissions(): array
    {
        if (! $this->isStaff() || ! $this->isActive() || $this->staff_role === null) {
            return [];
        }

        $base = $this->staff_role->permissions();
        $roles = $this->relationLoaded('roles') ? $this->roles : $this->roles()->with('permissions:id,slug')->get();
        $fromDb = $roles->flatMap(fn (Role $r) => $r->permissions->pluck('slug'))->all();

        return array_values(array_unique(array_merge($base, $fromDb)));
    }

    public function bumpSessionVersion(): void
    {
        $this->forceFill([
            'session_version' => (string) Str::uuid(),
        ])->save();
    }

    public function suspend(?string $reason = null): void
    {
        $this->forceFill([
            'status' => UserStatus::Suspended,
            'suspended_at' => now(),
            'suspension_reason' => $reason,
        ])->save();

        $this->bumpSessionVersion();
    }

    public function activate(): void
    {
        $this->forceFill([
            'status' => UserStatus::Active,
            'suspended_at' => null,
            'suspension_reason' => null,
        ])->save();
    }

    public function profile(): HasOne
    {
        return $this->hasOne(CustomerProfile::class);
    }

    public function addresses(): HasMany
    {
        return $this->hasMany(Address::class);
    }

    public function consentRecords(): HasMany
    {
        return $this->hasMany(ConsentRecord::class);
    }

    public function roles(): BelongsToMany
    {
        return $this->belongsToMany(Role::class, 'user_role')->withTimestamps()->withPivot('team_id');
    }

    public function teams(): BelongsToMany
    {
        return $this->belongsToMany(Team::class)->withTimestamps()->withPivot('membership_role');
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    public function carts(): HasMany
    {
        return $this->hasMany(Cart::class);
    }

    public function customerNotes(): HasMany
    {
        return $this->hasMany(CustomerNote::class)->latest('id');
    }
}
