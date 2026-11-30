<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ForgotPasswordRequest;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Password;

class ForgotPasswordController extends Controller
{
    public function __invoke(ForgotPasswordRequest $request): JsonResponse
    {
        // Always return the same message to avoid account enumeration.
        Password::broker()->sendResetLink($request->only('email'));

        return ApiResponse::message(
            'If that email exists, a password reset link has been sent.'
        );
    }
}
