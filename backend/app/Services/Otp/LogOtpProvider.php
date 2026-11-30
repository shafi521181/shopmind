<?php

namespace App\Services\Otp;

use Illuminate\Support\Facades\Log;

/**
 * Local/dev only adapter — never enable OTP_PROVIDER=log in production.
 */
class LogOtpProvider implements OtpProvider
{
    public function isConfigured(): bool
    {
        return (bool) config('shopmind.otp.enabled')
            && config('app.env') !== 'production';
    }

    public function name(): string
    {
        return 'log';
    }

    public function send(string $phoneE164, string $code): void
    {
        Log::channel(config('logging.default'))->warning('otp.dev_delivery', [
            'phone_last4' => substr($phoneE164, -4),
            'provider' => $this->name(),
            // Intentionally omitted plaintext code from structured fields in non-local;
            // only included when APP_DEBUG for local QA.
            'code' => config('app.debug') ? $code : '[redacted]',
        ]);
    }
}
