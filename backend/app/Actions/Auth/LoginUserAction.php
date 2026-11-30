<?php

namespace App\Actions\Auth;

use App\Enums\UserType;
use App\Exceptions\AccountInactiveException;
use App\Exceptions\AccountSuspendedException;
use App\Exceptions\DomainException;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class LoginUserAction
{
    /**
     * @param  array{email: string, password: string, remember?: bool, expected_type?: string|null}  $credentials
     */
    public function execute(Request $request, array $credentials): User
    {
        $email = Str::lower($credentials['email']);
        $throttleKey = Str::transliterate(Str::lower($email).'|'.$request->ip());

        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);
            throw new DomainException(
                'Too many login attempts. Try again in '.$seconds.' seconds.',
                429,
                'login_throttled',
            );
        }

        /** @var User|null $user */
        $user = User::query()->where('email', $email)->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            RateLimiter::hit($throttleKey, 60);
            throw ValidationException::withMessages([
                'email' => ['These credentials do not match our records.'],
            ]);
        }

        if ($user->isSuspended()) {
            RateLimiter::hit($throttleKey, 60);
            throw new AccountSuspendedException;
        }

        if (! $user->canAuthenticate()) {
            RateLimiter::hit($throttleKey, 60);
            throw new AccountInactiveException;
        }

        $expected = $credentials['expected_type'] ?? null;
        if ($expected === UserType::Customer->value && ! $user->isCustomer()) {
            throw new DomainException('Use the staff admin sign-in for this account.', 403, 'wrong_portal');
        }
        if ($expected === UserType::Staff->value && ! $user->isStaff()) {
            throw new DomainException('Staff credentials are required for the admin portal.', 403, 'wrong_portal');
        }

        Auth::login($user, (bool) ($credentials['remember'] ?? false));
        $request->session()->regenerate();

        $user->forceFill([
            'last_login_at' => now(),
        ])->save();

        if (! $user->session_version) {
            $user->bumpSessionVersion();
        }

        $request->session()->put('session_version', $user->session_version);

        RateLimiter::clear($throttleKey);

        return $user->fresh();
    }
}
