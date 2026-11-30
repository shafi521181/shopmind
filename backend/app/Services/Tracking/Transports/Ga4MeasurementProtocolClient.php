<?php

namespace App\Services\Tracking\Transports;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use InvalidArgumentException;

/**
 * GA4 Measurement Protocol HTTP client. Secrets stay server-side; never log api_secret.
 */
class Ga4MeasurementProtocolClient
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
                'response' => ['error' => 'tracking_live_calls_not_authorized', 'provider' => 'ga4_mp'],
                'attempts' => 0,
            ];
        }

        $this->assertValidPayload($payload);

        $measurementId = (string) config('shopmind.tracking.ga4.measurement_id', '');
        $apiSecret = (string) config('shopmind.tracking.ga4.api_secret', '');
        $endpoint = (string) config('shopmind.tracking.ga4.endpoint', 'https://www.google-analytics.com/mp/collect');

        if ($measurementId === '' || $apiSecret === '') {
            return [
                'ok' => false,
                'status' => null,
                'response' => ['error' => 'ga4_credentials_missing'],
                'attempts' => 0,
            ];
        }

        $url = $endpoint.'?'.http_build_query([
            'measurement_id' => $measurementId,
            'api_secret' => $apiSecret,
        ]);

        $timeout = max(1, (int) config('shopmind.tracking.timeout_seconds', 5));
        $maxAttempts = max(1, (int) config('shopmind.tracking.max_attempts', 3));
        $backoff = config('shopmind.tracking.retry_backoff_ms', [200, 500, 1000]);
        $attempts = 0;
        $last = ['ok' => false, 'status' => null, 'response' => ['error' => 'ga4_no_attempt'], 'attempts' => 0];

        for ($i = 0; $i < $maxAttempts; $i++) {
            $attempts++;
            try {
                $response = Http::acceptJson()
                    ->asJson()
                    ->timeout($timeout)
                    ->withHeaders(['User-Agent' => 'ShopMind-Tracking/1.0'])
                    ->post($url, $payload);

                $status = $response->status();
                // MP collect returns 204 on success; 2xx accepted.
                $ok = $response->successful();
                $body = $response->json();
                $last = [
                    'ok' => $ok,
                    'status' => $status,
                    'response' => [
                        'http_status' => $status,
                        'provider' => 'ga4_mp',
                        'body' => is_array($body) ? $this->sanitizeBody($body) : [],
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
                        'error' => 'ga4_timeout_or_connection',
                        'provider' => 'ga4_mp',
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
        if (! isset($payload['client_id']) || ! is_string($payload['client_id']) || $payload['client_id'] === '') {
            throw new InvalidArgumentException('GA4 payload requires client_id.');
        }
        if (! isset($payload['events']) || ! is_array($payload['events']) || $payload['events'] === []) {
            throw new InvalidArgumentException('GA4 payload requires events.');
        }
        foreach ($payload['events'] as $event) {
            if (! is_array($event) || empty($event['name']) || ! is_string($event['name'])) {
                throw new InvalidArgumentException('GA4 event requires name.');
            }
            $params = is_array($event['params'] ?? null) ? $event['params'] : [];
            if (($event['name'] === 'purchase') && (! isset($params['currency']) || ! isset($params['value']))) {
                throw new InvalidArgumentException('GA4 purchase requires currency and value.');
            }
            if (isset($params['currency']) && (! is_string($params['currency']) || strlen($params['currency']) !== 3)) {
                throw new InvalidArgumentException('GA4 currency must be ISO 4217.');
            }
            // ShopMind settles BDT — reject fabricated non-BDT purchase currency.
            if (($event['name'] === 'purchase') && isset($params['currency']) && strtoupper((string) $params['currency']) !== 'BDT') {
                throw new InvalidArgumentException('GA4 purchase currency must be BDT.');
            }
            if (($event['name'] === 'purchase') && (! isset($params['transaction_id']) || $params['transaction_id'] === '')) {
                throw new InvalidArgumentException('GA4 purchase requires transaction_id.');
            }
        }
    }

    private function liveHttpAllowed(): bool
    {
        return (string) config('shopmind.tracking.transport', 'mock') === 'live'
            && (bool) config('shopmind.tracking.live_calls_authorized', false);
    }

    /**
     * @param  array<string, mixed>  $body
     * @return array<string, mixed>
     */
    private function sanitizeBody(array $body): array
    {
        unset($body['api_secret'], $body['secret']);

        return $body;
    }
}
