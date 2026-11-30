<?php

namespace App\Actions\Auth;

use App\Enums\UserStatus;
use App\Enums\UserType;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class RegisterCustomerAction
{
    /**
     * @param  array{name: string, email: string, password: string, phone?: string|null}  $data
     */
    public function execute(array $data): User
    {
        return DB::transaction(function () use ($data) {
            $user = User::query()->create([
                'type' => UserType::Customer,
                'status' => UserStatus::Active,
                'name' => $data['name'],
                'email' => Str::lower($data['email']),
                'phone' => $data['phone'] ?? null,
                'password' => $data['password'],
                'session_version' => (string) Str::uuid(),
            ]);

            event(new Registered($user));

            return $user;
        });
    }
}
