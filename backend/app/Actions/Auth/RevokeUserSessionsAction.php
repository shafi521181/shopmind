<?php

namespace App\Actions\Auth;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class RevokeUserSessionsAction
{
    /**
     * Revoke other browser sessions and Sanctum tokens.
     * When $all is true, also ends the current session (caller should logout).
     */
    public function execute(User $user, Request $request, bool $all = false): void
    {
        $user->bumpSessionVersion();

        $user->tokens()->delete();

        $query = DB::table('sessions')->where('user_id', $user->id);

        if (! $all) {
            $query->where('id', '!=', $request->session()->getId());
        }

        $query->delete();

        if (! $all) {
            $request->session()->put('session_version', $user->session_version);
        }
    }
}
