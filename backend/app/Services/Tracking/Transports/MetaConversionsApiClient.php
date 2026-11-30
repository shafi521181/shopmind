<?php

namespace App\Services\Tracking\Transports;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use InvalidArgumentException;

/**
 * Meta Conversions API HTTP client. Access token stays server-side; never logged.
 */
class MetaConversionsApiClient
{
    /**
     * @param  array<string, mixed>  $payload
     * @return array{ok: bool, status: ?int, response: array<string, mixed>, attempts: int}
     */
    public function send(array $payload): array
    {
        if (! $this->liveHttpAllowed()) {
            return [
                'ok' => false,
                'status' => null,
                'response' => ['error' => 'tracking_live_calls_not_authorized', 'provider' => 'meta_capi'],
                'attempts' => 0,
            ];
        }

        $this->assertValidPayload($payload);

        $pixelId = (string) config('shopmind.tracking.meta.pixel_id', '');
        $token = (string) config('shopmind.tracking.meta.access_token', '');
        $version = (string) config('shopmind.tracking.meta.graph_version', 'v21.0');
        $base = rtrim((string) config('shopmind.tracking.meta.graph_base_url', 'https://graph.facebook.com'), '/');

        if ($pixelId === '' || $token === '') {
            return [
                'ok' => false,
                'status' => null,
                'response' => ['error' => 'meta_credentials_missing'],
                'attempts' => 0,
            ];
        }

        $body = $payload;
        $testCode = (string) config('shopmind.tracking.meta.test_event_code', '');
        if ($testCode !== '') {
            $body['test_event_code'] = $testCode;
        }

        $url = "{$base}/{$version}/{$pixelId}/events";
        $timeout = max(1, (int) config('shopmind.tracking.timeout_seconds', 5));
        $maxAttempts = max(1, (int) config('shopmind.tracking.max_attempts', 3));
        $backoff = config('shopmind.tracking.retry_backoff_ms', [200, 500, 1000]);
        $attempts = 0;
        $last = ['ok' => false, 'status' => null, 'response' => ['error' => 'meta_no_attempt'], 'attempts' => 0];

        for ($i = 0; $i < $maxAttempts; $i++) {
            $attempts++;
            try {
                $response = Http::acceptJson()
                    ->asJson()
                    ->timeout($timeout)
                    ->withToken($token)
                    ->withHeaders(['User-Agent' => 'ShopMind-Tracking/1.0'])
                    ->post($url, $body);

                $status = $response->status();
                $json = $response->json();
                // Meta returns events_received on success; treat 2xx without error as ok.
                $ok = $response->successful() && is_array($json) && ! isset($json['error']);

                $last = [
                    'ok' => $ok,
                    'status' => $status,
                    'response' => [
                        'http_status' => $status,
                        'provider' => 'meta_capi',
                        'events_received' => is_array($json) ? ($json['events_received'] ?? null) : null,
                        'fbtrace_id' => is_array($json) ? ($json['fbtrace_id'] ?? null) : null,
                        'error_type' => is_array($json['error'] ?? null) ? ($json['error']['type'] ?? 'error') : null,
                    ],
                    'attempts' => $attempts,
                ];

                if ($ok || ($status >= 400 && $status < 500 && $status !== 429)) {
                    return $last;
                }
            } catch (ConnectionException $e) {
                $last = [
                    'ok' => false,
                    'status' => null,
                    'response' => [
                        'error' => 'meta_timeout_or_connection',
                        'provider' => 'meta_capi',
                        'message' => 'connection_failed',
                    ],
                    'attempts' => $attempts,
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
     * @param  array<string, mixed>  $payload
     */
    public function assertValidPayload(array $payload): void
    {
        if (! isset($payload['data']) || ! is_array($payload['data']) || $payload['data'] === []) {
            throw new InvalidArgumentException('Meta CAPI payload requires data[].');
        }
        foreach ($payload['data'] as $event) {
            if (! is_array($event)) {
                throw new InvalidArgumentException('Meta CAPI event must be an object.');
            }
            foreach (['event_name', 'event_time', 'event_id', 'action_source'] as $required) {
                if (! isset($event[$required]) || $event[$required] === '' || $event[$required] === null) {
                    throw new InvalidArgumentException("Meta CAPI event requires {$required}.");
                }
            }
            if (! is_int($event['event_time']) && ! ctype_digit((string) $event['event_time'])) {
                throw new InvalidArgumentException('Meta CAPI event_time must be a unix timestamp.');
            }
            $custom = is_array($event['custom_data'] ?? null) ? $event['custom_data'] : [];
            if (($event['event_name'] === 'Purchase') && (! isset($custom['currency']) || ! isset($custom['value']))) {
                throw new InvalidArgumentException('Meta Purchase requires currency and value.');
            }
            if (isset($custom['currency']) && (! is_string($custom['currency']) || strlen($custom['currency']) !== 3)) {
                throw new InvalidArgumentException('Meta currency must be ISO 4217.');
            }
            if (($event['event_name'] === 'Purchase') && isset($custom['currency']) && strtoupper((string) $custom['currency']) !== 'BDT') {
                throw new InvalidArgumentException('Meta Purchase currency must be BDT.');
            }

            $userData = is_array($event['user_data'] ?? null) ? $event['user_data'] : [];
            foreach (['email', 'phone', 'em', 'ph', 'fn', 'ln'] as $forbidden) {
                if (array_key_exists($forbidden, $userData)) {
                    throw new InvalidArgumentException('Meta CAPI payload must not include raw PII fields.');
                }
            }
            if (isset($userData['external_id'])) {
                $ids = is_array($userData['external_id']) ? $userData['external_id'] : [$userData['external_id']];
                foreach ($ids as $id) {
                    if (! is_string($id) || ! preg_match('/^[a-f0-9]{64}$/', $id)) {
                        throw new InvalidArgumentException('Meta external_id must be SHA-256 hex.');
                    }
                }
            }
        }
    }

    private function liveHttpAllowed(): bool
    {
        return (string) config('shopmind.tracking.transport', 'mock') === 'live'
            && (bool) config('shopmind.tracking.live_calls_authorized', false);
    }
}
