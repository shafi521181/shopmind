<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Auth\Events\Verified;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class VerifyEmailController extends Controller
{
    /**
     * Signed link verification (works for authenticated or hash-validated guest click).
     */
    public function __invoke(Request $request, int $id, string $hash): JsonResponse
    {
        /** @var User|null $user */
        $user = User::query()->findOrFail($id);

        if (! hash_equals(sha1($user->getEmailForVerification()), $hash)) {
            return ApiResponse::message('Invalid verification link.', 403, ['code' => 'invalid_signature']);
        }

        if (! $request->hasValidSignature()) {
            return ApiResponse::message('Verification link expired or invalid.', 403, ['code' => 'invalid_signature']);
        }

        if (! $user->hasVerifiedEmail()) {
            $user->markEmailAsVerified();
            event(new Verified($user));
        }

        return ApiResponse::message('Email verified.');
    }
}
