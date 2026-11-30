<?php

namespace Tests\Support;

use App\Services\Otp\OtpProvider;

class CapturingOtpProvider implements OtpProvider
{
    public ?string $lastCode = null;

    public function isConfigured(): bool
    {
        return true;
    }

    public function name(): string
    {
        return 'capture';
    }

    public function send(string $phoneE164, string $code): void
    {
        $this->lastCode = $code;
    }
}
