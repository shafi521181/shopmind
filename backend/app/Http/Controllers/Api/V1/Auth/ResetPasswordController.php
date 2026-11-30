<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Actions\Auth\RevokeUserSessionsAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ResetPasswordRequest;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;

class ResetPasswordController extends Controller
{
    public function __invoke(
        ResetPasswordRequest $request,
        RevokeUserSessionsAction $revokeSessions,
    ): JsonResponse {
        $status = Password::broker()->reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function (User $user, string $password) use ($request, $revokeSessions): void {
                $user->forceFill([
                    'password' => $password,
                    'remember_token' => Str::random(60),
                ])->save();

                $revokeSessions->execute($user, $request, all: true);

                event(new PasswordReset($user));
            }
        );

        if ($status !== Password::PASSWORD_RESET) {
            return ApiResponse::message(
                __($status),
                422,
                ['errors' => ['email' => [__($status)]]]
            );
        }

        return ApiResponse::message('Password has been reset.');
    }
}
