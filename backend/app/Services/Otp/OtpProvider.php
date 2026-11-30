<?php

namespace App\Services\Otp;

interface OtpProvider
{
    public function isConfigured(): bool;

    public function name(): string;

    /**
     * Deliver a one-time code. Implementations must never log the plaintext code
     * at info level in production channels.
     */
    public function send(string $phoneE164, string $code): void;
}
