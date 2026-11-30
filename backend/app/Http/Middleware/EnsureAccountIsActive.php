<?php

namespace App\Http\Middleware;

use App\Exceptions\AccountInactiveException;
use App\Exceptions\AccountSuspendedException;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAccountIsActive
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user === null) {
            return $next($request);
        }

        if ($user->isSuspended()) {
            throw new AccountSuspendedException;
        }

        if (! $user->canAuthenticate()) {
            throw new AccountInactiveException;
        }

        $sessionVersion = $request->hasSession() ? $request->session()->get('session_version') : null;
        if ($user->session_version && $sessionVersion && $sessionVersion !== $user->session_version) {
            auth()->guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return response()->json([
                'message' => 'Session has been revoked.',
                'code' => 'session_revoked',
            ], 401);
        }

        return $next($request);
    }
}
