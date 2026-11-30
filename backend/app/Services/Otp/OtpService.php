<?php

namespace App\Services\Otp;

use App\Exceptions\DomainException;
use App\Exceptions\OtpNotConfiguredException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class OtpService
{
    public function __construct(
        private readonly OtpProvider $provider,
    ) {}

    public function provider(): OtpProvider
    {
        return $this->provider;
    }

    public function assertConfigured(): void
    {
        if (! config('shopmind.otp.enabled') || ! $this->provider->isConfigured()) {
            throw new OtpNotConfiguredException;
        }
    }

    public function issue(string $phoneE164, string $purpose = 'login'): void
    {
        $this->assertConfigured();

        $length = (int) config('shopmind.otp.length', 6);
        $ttl = (int) config('shopmind.otp.ttl_seconds', 300);
        $code = $this->generateNumericCode($length);

        Cache::put($this->cacheKey($phoneE164, $purpose), [
            'hash' => Hash::make($code),
            'attempts' => 0,
        ], $ttl);

        $this->provider->send($phoneE164, $code);
    }

    public function verify(string $phoneE164, string $code, string $purpose = 'login'): bool
    {
        $this->assertConfigured();

        $key = $this->cacheKey($phoneE164, $purpose);
        $payload = Cache::get($key);

        if (! is_array($payload) || empty($payload['hash'])) {
            throw new DomainException('OTP expired or not requested.', 422, 'otp_expired');
        }

        $attempts = (int) ($payload['attempts'] ?? 0);
        $max = (int) config('shopmind.otp.max_attempts', 5);

        if ($attempts >= $max) {
            Cache::forget($key);
            throw new DomainException('Too many OTP attempts.', 429, 'otp_locked');
        }

        $payload['attempts'] = $attempts + 1;
        Cache::put($key, $payload, (int) config('shopmind.otp.ttl_seconds', 300));

        if (! Hash::check($code, $payload['hash'])) {
            return false;
        }

        Cache::forget($key);

        return true;
    }

    private function cacheKey(string $phoneE164, string $purpose): string
    {
        return 'otp:'.hash('sha256', $purpose.'|'.$phoneE164);
    }

    private function generateNumericCode(int $length): string
    {
        $max = (10 ** $length) - 1;
        $num = random_int(0, $max);

        return Str::padLeft((string) $num, $length, '0');
    }
}
