<?php

namespace App\Services\Payments\Support;

/**
 * Strip card-sensitive fields before persistence.
 */
final class PayloadSanitizer
{
    private const BLOCKED_KEYS = [
        'card_number', 'cardNumber', 'pan', 'cvv', 'cvc', 'cvv2',
        'security_code', 'track1', 'track2', 'track_data',
        'expiry_month', 'expiry_year', 'exp_month', 'exp_year',
        'card_pin', 'pin', 'password', 'otp',
        'store_passwd', 'store_password', 'app_secret', 'appSecret',
        'id_token', 'refresh_token', 'authorization', 'webhook_secret',
    ];

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public static function sanitize(array $payload): array
    {
        $out = [];
        foreach ($payload as $key => $value) {
            $normalized = strtolower((string) $key);
            if (in_array($normalized, array_map('strtolower', self::BLOCKED_KEYS), true)) {
                continue;
            }
            if (is_array($value)) {
                $out[$key] = self::sanitize($value);

                continue;
            }
            // Redact long numeric strings that look like PANs
            if (is_string($value) && preg_match('/^\d{12,19}$/', preg_replace('/\s+/', '', $value) ?? '') === 1) {
                $out[$key] = '[REDACTED]';

                continue;
            }
            $out[$key] = $value;
        }

        return $out;
    }
}
