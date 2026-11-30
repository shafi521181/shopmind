<?php

namespace App\Services\Otp;

use App\Exceptions\OtpNotConfiguredException;

class NullOtpProvider implements OtpProvider
{
    public function isConfigured(): bool
    {
        return false;
    }

    public function name(): string
    {
        return 'null';
    }

    public function send(string $phoneE164, string $code): void
    {
        throw new OtpNotConfiguredException(
            'Mobile OTP is disabled. Configure OTP_ENABLED and a real provider.'
        );
    }
}
