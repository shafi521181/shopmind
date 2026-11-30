<?php

namespace App\Services\Shipping\Providers\Steadfast;

use App\Exceptions\DomainException;
use App\Services\Shipping\CourierProviderReadinessService;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Steadfast / Packzy HTTP client.
 * SHIP-LIVE-1: gated live HTTP, bounded timeout/retry, redacted error bodies.
 */
class SteadfastClient
{
    /**
     * @param  array<string, mixed>  $body
     * @return array<string, mixed>
     */
    public function createOrder(array $body): array
    {
        $payload = $this->send('POST', '/create_order', $body);
        $consignment = $payload['consignment'] ?? null;
        if (! is_array($consignment) || $consignment === []) {
            throw new DomainException('Steadfast create-order response was malformed.', 502, 'steadfast_order_malformed', $this->redact($payload));
        }

        return $consignment;
    }

    /**
     * @return array<string, mixed>
     */
    public function statusByConsignmentId(string|int $consignmentId): array
    {
        return $this->send('GET', '/status_by_cid/'.rawurlencode((string) $consignmentId));
    }

    /**
     * @return array<string, mixed>
     */
    public function statusByInvoice(string $invoice): array
    {
        return $this->send('GET', '/status_by_invoice/'.rawurlencode($invoice));
    }

    /**
     * @return array<string, mixed>
     */
    public function statusByTrackingCode(string $trackingCode): array
    {
        return $this->send('GET', '/status_by_trackingcode/'.rawurlencode($trackingCode));
    }

    private function baseUrl(): string
    {
        return rtrim((string) config('shopmind.shipping_providers.steadfast.base_url', 'https://portal.packzy.com/api/v1'), '/');
    }

    /**
     * @param  array<string, mixed>|null  $body
     * @return array<string, mixed>
     */
    private function send(string $method, string $path, ?array $body = null): array
    {
        app(CourierProviderReadinessService::class)->assertHttpAuthorized('steadfast');

        $timeout = (int) config('shopmind.shipping_providers.steadfast.timeout_seconds', 30);
        $maxAttempts = max(1, (int) config('shopmind.shipping_providers.steadfast.max_attempts', 3));
        $backoff = config('shopmind.shipping_providers.steadfast.retry_backoff_ms', [200, 500, 1000]);
        $apiKey = (string) config('shopmind.shipping_providers.steadfast.api_key');
        $secretKey = (string) config('shopmind.shipping_providers.steadfast.secret_key');

        if ($apiKey === '' || $secretKey === '') {
            throw new DomainException('Steadfast API credentials are missing.', 503, 'shipping_provider_unavailable');
        }

        $url = $this->baseUrl().$path;
        $attempt = 0;
        $lastException = null;

        while ($attempt < $maxAttempts) {
            $attempt++;
            try {
                $pending = Http::acceptJson()
                    ->asJson()
                    ->timeout($timeout)
                    ->withHeaders([
                        'Accept' => 'application/json',
                        'api-key' => $apiKey,
                        'secret-key' => $secretKey,
                    ]);

                $response = match (strtoupper($method)) {
                    'GET' => $pending->get($url),
                    'POST' => $pending->post($url, $body ?? []),
                    default => throw new DomainException('Unsupported Steadfast HTTP method.', 500, 'steadfast_http_method'),
                };

                if ($response->status() === 429 && $attempt < $maxAttempts) {
                    $this->sleepBackoff($backoff, $attempt);
                    continue;
                }

                return $this->decode($response);
            } catch (ConnectionException $e) {
                $lastException = $e;
                Log::warning('steadfast.http.timeout', [
                    'attempt' => $attempt,
                    'path' => $path,
                    // Never log api-key, secret-key, or recipient PII.
                ]);
                if ($attempt >= $maxAttempts) {
                    break;
                }
                $this->sleepBackoff($backoff, $attempt);
            }
        }

        throw new DomainException('Steadfast request timed out or could not connect.', 504, 'steadfast_timeout', [
            'attempts' => $attempt,
            'error_class' => $lastException ? $lastException::class : null,
        ]);
    }

    /**
     * @param  list<int>|mixed  $backoff
     */
    private function sleepBackoff(mixed $backoff, int $attempt): void
    {
        $ms = is_array($backoff)
            ? (int) ($backoff[min($attempt - 1, count($backoff) - 1)] ?? 200)
            : 200;
        usleep(max(0, $ms) * 1000);
    }

    /**
     * @return array<string, mixed>
     */
    private function decode(Response $response): array
    {
        $status = $response->status();
        $json = $response->json();
        $json = is_array($json) ? $json : [];

        if ($status === 401 || $status === 403) {
            throw new DomainException(
                (string) ($json['message'] ?? 'Steadfast authentication failed.'),
                401,
                'steadfast_auth_failed',
                $this->redact($json),
            );
        }

        if ($status === 429) {
            throw new DomainException('Steadfast rate limit exceeded. Retry later.', 429, 'steadfast_rate_limited', $this->redact($json));
        }

        if ($status === 422) {
            throw new DomainException(
                (string) ($json['message'] ?? 'Steadfast rejected the request.'),
                422,
                'steadfast_validation_failed',
                is_array($json['errors'] ?? null) ? $this->redact($json['errors']) : $this->redact($json),
            );
        }

        // Steadfast often returns HTTP 200 with a business status field.
        $businessStatus = $json['status'] ?? null;
        if (is_numeric($businessStatus) && (int) $businessStatus >= 400) {
            $message = strtolower((string) ($json['message'] ?? ''));
            if (str_contains($message, 'invoice') && (str_contains($message, 'exist') || str_contains($message, 'already') || str_contains($message, 'unique'))) {
                throw new DomainException(
                    'Steadfast rejected a duplicate invoice booking.',
                    422,
                    'duplicate_courier_booking',
                    $this->redact($json),
                );
            }

            throw new DomainException(
                (string) ($json['message'] ?? 'Steadfast API request failed.'),
                422,
                'steadfast_api_error',
                $this->redact($json),
            );
        }

        if ($status >= 400) {
            throw new DomainException(
                (string) ($json['message'] ?? 'Steadfast API request failed.'),
                $status >= 500 ? 502 : $status,
                'steadfast_http_error',
                ['http_status' => $status, 'body' => $this->redact($json)],
            );
        }

        return $json;
    }

    /**
     * @param  mixed  $payload
     * @return array<string, mixed>
     */
    private function redact(mixed $payload): array
    {
        if (! is_array($payload)) {
            return [];
        }
        $blocked = ['api-key', 'api_key', 'secret-key', 'secret_key', 'recipient_phone', 'phone', 'password', 'access_token'];
        $out = [];
        foreach ($payload as $key => $value) {
            if (in_array((string) $key, $blocked, true)) {
                $out[$key] = '[redacted]';
            } elseif (is_array($value)) {
                $out[$key] = $this->redact($value);
            } else {
                $out[$key] = $value;
            }
        }

        return $out;
    }
}
