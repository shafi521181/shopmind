<?php

namespace App\Services\Payments\Providers\Bkash;

use App\Exceptions\DomainException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

/**
 * bKash Tokenized Checkout client (developer.bka.sh — grant/create/execute/query/refund).
 * Base URL defaults match public sandbox host; production host is tokenized.pay.bka.sh.
 */
class BkashClient
{
    public function baseUrl(): string
    {
        $configured = config('shopmind.payments.bkash.base_url');
        if (is_string($configured) && $configured !== '') {
            return rtrim($configured, '/');
        }

        return (bool) config('shopmind.payments.bkash.sandbox', true)
            ? 'https://tokenized.sandbox.bka.sh/v1.2.0-beta'
            : 'https://tokenized.pay.bka.sh/v1.2.0-beta';
    }

    public function idToken(): string
    {
        $cacheKey = 'bkash_id_token_'.md5((string) config('shopmind.payments.bkash.app_key'));
        $cached = Cache::get($cacheKey);
        if (is_string($cached) && $cached !== '') {
            return $cached;
        }

        try {
            $response = Http::withHeaders([
                'Content-Type' => 'application/json',
                'Accept' => 'application/json',
                'username' => (string) config('shopmind.payments.bkash.username'),
                'password' => (string) config('shopmind.payments.bkash.password'),
            ])
                ->timeout((int) config('shopmind.payments.bkash.timeout_seconds', 30))
                ->post($this->baseUrl().'/tokenized/checkout/token/grant', [
                    'app_key' => config('shopmind.payments.bkash.app_key'),
                    'app_secret' => config('shopmind.payments.bkash.app_secret'),
                ]);
        } catch (ConnectionException $e) {
            throw new DomainException('bKash grant token timed out or could not connect.', 504, 'bkash_timeout');
        }

        if (! $response->successful()) {
            throw new DomainException('bKash grant token failed.', 502, 'bkash_token_failed');
        }

        $json = $response->json();
        $token = is_array($json) ? ($json['id_token'] ?? null) : null;
        if (! is_string($token) || $token === '') {
            throw new DomainException('bKash grant token missing id_token.', 502, 'bkash_token_missing');
        }

        $expires = (int) (is_array($json) ? ($json['expires_in'] ?? 3600) : 3600);
        Cache::put($cacheKey, $token, max(60, $expires - 60));

        return $token;
    }

    /**
     * @param  array<string, mixed>  $body
     * @return array<string, mixed>
     */
    public function createPayment(array $body): array
    {
        return $this->authorizedPost('/tokenized/checkout/create', $body);
    }

    /**
     * @return array<string, mixed>
     */
    public function executePayment(string $paymentId): array
    {
        return $this->authorizedPost('/tokenized/checkout/execute', [
            'paymentID' => $paymentId,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function queryPayment(string $paymentId): array
    {
        return $this->authorizedPost('/tokenized/checkout/payment/status', [
            'paymentID' => $paymentId,
        ]);
    }

    /**
     * @param  array<string, mixed>  $body
     * @return array<string, mixed>
     */
    public function refund(array $body): array
    {
        // Official refund path per developer.bka.sh refund-transaction docs.
        return $this->authorizedPost('/tokenized/checkout/payment/refund', $body);
    }

    /**
     * @param  array<string, mixed>  $body
     * @return array<string, mixed>
     */
    private function authorizedPost(string $path, array $body): array
    {
        try {
            $response = Http::withHeaders([
                'Content-Type' => 'application/json',
                'Accept' => 'application/json',
                'authorization' => $this->idToken(),
                'x-app-key' => (string) config('shopmind.payments.bkash.app_key'),
            ])
                ->timeout((int) config('shopmind.payments.bkash.timeout_seconds', 30))
                ->post($this->baseUrl().$path, $body);
        } catch (ConnectionException $e) {
            throw new DomainException('bKash API timed out or could not connect: '.$path, 504, 'bkash_timeout');
        }

        if (! $response->successful()) {
            throw new DomainException('bKash API request failed: '.$path, 502, 'bkash_api_failed');
        }

        $json = $response->json();
        if (! is_array($json)) {
            throw new DomainException('bKash returned invalid JSON.', 502, 'bkash_invalid_response');
        }

        return $json;
    }
}
