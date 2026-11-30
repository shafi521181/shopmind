<?php

namespace App\Services\Crm\Providers;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

/**
 * Graph API HTTP helper. Default mock_transport never opens sockets.
 * Live mode requires CRM_LIVE_SENDS_AUTHORIZED + credentials (ops only).
 */
class SocialHttpClient
{
    public function mockTransport(): bool
    {
        return (bool) config('shopmind.crm.mock_transport', true)
            || ! (bool) config('shopmind.crm.live_sends_authorized', false);
    }

    /**
     * @param  array<string, mixed>  $json
     * @return array{ok: bool, status: ?int, body: array<string, mixed>, mode: string, attempts: int}
     */
    public function postJson(string $url, string $accessToken, array $json): array
    {
        if ($this->mockTransport()) {
            return [
                'ok' => true,
                'status' => 200,
                'mode' => 'mock',
                'attempts' => 1,
                'body' => [
                    'message_id' => 'mock_'.Str::lower(Str::random(16)),
                    'messages' => [['id' => 'mock_'.Str::lower(Str::random(16))]],
                    'note' => 'Mock social outbound — no network call. Live delivery UNVERIFIED.',
                ],
            ];
        }

        $timeout = max(1, (int) config('shopmind.crm.http_timeout_seconds', 5));
        $maxAttempts = max(1, (int) config('shopmind.crm.http_max_attempts', 3));
        $backoff = config('shopmind.crm.http_retry_backoff_ms', [200, 500, 1000]);
        $attempts = 0;
        $last = ['ok' => false, 'status' => null, 'mode' => 'live', 'attempts' => 0, 'body' => ['error' => 'no_attempt']];

        for ($i = 0; $i < $maxAttempts; $i++) {
            $attempts++;
            try {
                $response = Http::withToken($accessToken)
                    ->acceptJson()
                    ->timeout($timeout)
                    ->withHeaders([
                        'User-Agent' => 'ShopMind-CRM/1.0',
                        'Content-Type' => 'application/json',
                    ])
                    ->withBody(json_encode($json) ?: '{}', 'application/json')
                    ->post($url);

                $body = $response->json();
                if (! is_array($body)) {
                    $decoded = json_decode($response->body(), true);
                    $body = is_array($decoded) ? $decoded : [];
                }
                $ok = $response->successful() && $body !== [] && ! isset($body['error']);
                $last = [
                    'ok' => $ok,
                    'status' => $response->status(),
                    'mode' => 'live',
                    'attempts' => $attempts,
                    'body' => $this->sanitize($body),
                ];

                if ($ok || ($response->status() >= 400 && $response->status() < 500 && $response->status() !== 429)) {
                    return $last;
                }
            } catch (ConnectionException) {
                $last = [
                    'ok' => false,
                    'status' => null,
                    'mode' => 'live',
                    'attempts' => $attempts,
                    'body' => ['error' => 'timeout_or_connection'],
                ];
            }

            $delay = (int) ($backoff[$i] ?? end($backoff) ?: 500);
            if ($i < $maxAttempts - 1 && $delay > 0) {
                usleep($delay * 1000);
            }
        }

        return $last;
    }

    /**
     * @param  array<string, mixed>  $body
     * @return array<string, mixed>
     */
    private function sanitize(array $body): array
    {
        $json = json_encode($body);
        $decoded = is_string($json) ? json_decode($json, true) : [];
        if (! is_array($decoded)) {
            return [];
        }

        array_walk_recursive($decoded, function (&$value, $key): void {
            $k = Str::lower((string) $key);
            if (str_contains($k, 'token') || str_contains($k, 'secret') || str_contains($k, 'password')
                || str_contains($k, 'authorization') || $k === 'appsecret_proof'
                || str_contains($k, 'email') || str_contains($k, 'phone')) {
                $value = '[redacted]';
            }
        });

        return $decoded;
    }
}
