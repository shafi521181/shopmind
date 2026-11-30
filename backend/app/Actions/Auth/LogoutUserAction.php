<?php

namespace App\Actions\Auth;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Laravel\Sanctum\TransientToken;

class LogoutUserAction
{
    public function execute(Request $request): void
    {
        $user = $request->user();

        if ($user !== null) {
            $token = $user->currentAccessToken();
            if ($token && ! $token instanceof TransientToken) {
                $token->delete();
            }
        }

        Auth::guard('web')->logout();

        // Prevent Sanctum AuthenticateSession from re-writing password_hash_* after logout.
        Auth::forgetGuards();

        $request->session()->invalidate();
        $request->session()->regenerateToken();
    }
}
