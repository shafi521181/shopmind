<?php

namespace Database\Factories;

use App\Enums\StaffRole;
use App\Enums\UserStatus;
use App\Enums\UserType;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\User>
 */
class UserFactory extends Factory
{
    protected static ?string $password;

    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'type' => UserType::Customer,
            'status' => UserStatus::Active,
            'staff_role' => null,
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'phone' => null,
            'email_verified_at' => now(),
            'phone_verified_at' => null,
            'password' => static::$password ??= Hash::make('Password1'),
            'remember_token' => Str::random(10),
            'session_version' => (string) Str::uuid(),
            'last_login_at' => null,
            'suspended_at' => null,
            'suspension_reason' => null,
        ];
    }

    public function unverified(): static
    {
        return $this->state(fn (array $attributes) => [
            'email_verified_at' => null,
        ]);
    }

    public function staff(?StaffRole $role = StaffRole::Admin): static
    {
        return $this->state(fn (array $attributes) => [
            'type' => UserType::Staff,
            'staff_role' => $role,
        ]);
    }

    public function suspended(?string $reason = 'Policy violation'): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => UserStatus::Suspended,
            'suspended_at' => now(),
            'suspension_reason' => $reason,
        ]);
    }
}
