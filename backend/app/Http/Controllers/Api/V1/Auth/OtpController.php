<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Exceptions\DomainException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\OtpRequestRequest;
use App\Http\Requests\Auth\OtpVerifyRequest;
use App\Models\User;
use App\Services\Otp\OtpService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;

class OtpController extends Controller
{
    public function request(OtpRequestRequest $request, OtpService $otp): JsonResponse
    {
        $data = $request->validated();
        $purpose = $data['purpose'] ?? 'login';

        $otp->issue($data['phone'], $purpose);

        return ApiResponse::message('If OTP is enabled, a code has been sent.');
    }

    public function verify(OtpVerifyRequest $request, OtpService $otp): JsonResponse
    {
        $data = $request->validated();
        $purpose = $data['purpose'] ?? 'login';

        if (! $otp->verify($data['phone'], $data['code'], $purpose)) {
            throw new DomainException('Invalid OTP code.', 422, 'otp_invalid', [
                'code' => ['The provided code is invalid.'],
            ]);
        }

        if ($purpose === 'verify_phone' && $request->user()) {
            $request->user()->forceFill([
                'phone' => $data['phone'],
                'phone_verified_at' => now(),
            ])->save();

            return ApiResponse::message('Phone verified.');
        }

        /** @var User|null $user */
        $user = User::query()->where('phone', $data['phone'])->first();

        if ($user === null) {
            throw new DomainException(
                'No account is linked to this phone number.',
                404,
                'phone_not_found',
            );
        }

        if (! $user->canAuthenticate() || $user->isSuspended()) {
            throw new DomainException('This account cannot sign in.', 403, 'account_inactive');
        }

        Auth::login($user);
        $request->session()->regenerate();
        $request->session()->put('session_version', $user->session_version);

        $user->forceFill([
            'phone_verified_at' => $user->phone_verified_at ?? now(),
            'last_login_at' => now(),
        ])->save();

        return ApiResponse::data([
            'id' => $user->id,
            'type' => $user->type?->value,
            'email' => $user->email,
            'phone' => $user->phone,
            'phone_verified' => true,
        ]);
    }
}
