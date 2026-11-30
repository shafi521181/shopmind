<?php

namespace App\Services\Shipping\Providers\Pathao;

use App\Exceptions\DomainException;
use App\Services\Shipping\CourierProviderReadinessService;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * HTTP client for the Pathao Courier Merchant (Aladdin) API.
 *
 * Contract sources (public Pathao merchant docs / Pathao-org WooCommerce plugin):
 * - POST /aladdin/api/v1/issue-token
 * - GET  /aladdin/api/v1/stores
 * - POST /aladdin/api/v1/orders
 * - GET  /aladdin/api/v1/orders/{consignment_id}/info
 * - GET  /aladdin/api/v1/countries/1/city-list
 * - GET  /aladdin/api/v1/cities/{city_id}/zone-list
 */
class PathaoClient
{
    public function baseUrl(): string
    {
        $sandbox = (bool) config('shopmind.shipping_providers.pathao.sandbox', true);

        return rtrim((string) config(
            $sandbox
                ? 'shopmind.shipping_providers.pathao.sandbox_base_url'
                : 'shopmind.shipping_providers.pathao.production_base_url'
        ), '/');
    }

    public function accessToken(): string
    {
        $cacheKey = 'shopmind.pathao.access_token.'.md5($this->baseUrl().'|'.(string) config('shopmind.shipping_providers.pathao.client_id'));

        $cached = Cache::get($cacheKey);
        if (is_string($cached) && $cached !== '') {
            return $cached;
        }

        $refresh = Cache::get($cacheKey.'.refresh');
        if (is_string($refresh) && $refresh !== '') {
            try {
                return $this->storeTokenPair($cacheKey, $this->issueToken([
                    'client_id' => (string) config('shopmind.shipping_providers.pathao.client_id'),
                    'client_secret' => (string) config('shopmind.shipping_providers.pathao.client_secret'),
                    'refresh_token' => $refresh,
                    'grant_type' => 'refresh_token',
                ]));
            } catch (DomainException) {
                // Fall through to password grant.
            }
        }

        return $this->storeTokenPair($cacheKey, $this->issueToken([
            'client_id' => (string) config('shopmind.shipping_providers.pathao.client_id'),
            'client_secret' => (string) config('shopmind.shipping_providers.pathao.client_secret'),
            'username' => (string) config('shopmind.shipping_providers.pathao.username'),
            'password' => (string) config('shopmind.shipping_providers.pathao.password'),
            'grant_type' => 'password',
        ]));
    }

    /**
     * @param  array<string, mixed>  $body
     * @return array<string, mixed>
     */
    public function issueToken(array $body): array
    {
        $response = $this->send('POST', '/aladdin/api/v1/issue-token', $body, withAuth: false);
        $data = $response;

        if (! isset($data['access_token']) || ! is_string($data['access_token']) || $data['access_token'] === '') {
            throw new DomainException('Pathao token response was malformed.', 502, 'pathao_token_malformed');
        }

        return $data;
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function stores(): array
    {
        $payload = $this->send('GET', '/aladdin/api/v1/stores');

        return $this->listFromData($payload['data'] ?? $payload);
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function cities(): array
    {
        $payload = $this->send('GET', '/aladdin/api/v1/countries/1/city-list');

        return $this->listFromData($payload['data'] ?? $payload);
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function zones(int $cityId): array
    {
        $payload = $this->send('GET', '/aladdin/api/v1/cities/'.$cityId.'/zone-list');

        return $this->listFromData($payload['data'] ?? $payload);
    }

    /**
     * @param  array<string, mixed>  $body
     * @return array<string, mixed>
     */
    public function createOrder(array $body): array
    {
        $payload = $this->send('POST', '/aladdin/api/v1/orders', $body);
        $data = is_array($payload['data'] ?? null) ? $payload['data'] : $payload;

        if (! is_array($data) || $data === []) {
            throw new DomainException('Pathao create-order response was malformed.', 502, 'pathao_order_malformed');
        }

        return $data;
    }

    /**
     * @return array<string, mixed>
     */
    public function orderInfo(string $consignmentId): array
    {
        $payload = $this->send('GET', '/aladdin/api/v1/orders/'.rawurlencode($consignmentId).'/info');
        $data = is_array($payload['data'] ?? null) ? $payload['data'] : $payload;

        if (! is_array($data) || $data === []) {
            throw new DomainException('Pathao order-info response was malformed.', 502, 'pathao_order_info_malformed');
        }

        return $data;
    }

    /**
     * @param  array<string, mixed>|null  $body
     * @return array<string, mixed>
     */
    private function send(string $method, string $path, ?array $body = null, bool $withAuth = true): array
    {
        app(CourierProviderReadinessService::class)->assertHttpAuthorized('pathao');

        $timeout = (int) config('shopmind.shipping_providers.pathao.timeout_seconds', 30);
        $maxAttempts = max(1, (int) config('shopmind.shipping_providers.pathao.max_attempts', 3));
        $backoff = config('shopmind.shipping_providers.pathao.retry_backoff_ms', [200, 500, 1000]);
        $url = $this->baseUrl().$path;
        $attempt = 0;
        $lastException = null;

        while ($attempt < $maxAttempts) {
            $attempt++;
            try {
                $pending = Http::acceptJson()
                    ->asJson()
                    ->timeout($timeout)
                    ->withHeaders(['Accept' => 'application/json']);

                if ($withAuth) {
                    $pending = $pending->withToken($this->accessToken());
                }

                $response = match (strtoupper($method)) {
                    'GET' => $pending->get($url),
                    'POST' => $pending->post($url, $body ?? []),
                    default => throw new DomainException('Unsupported Pathao HTTP method.', 500, 'pathao_http_method'),
                };

                if ($response->status() === 401 && $withAuth) {
                    $this->forgetTokens();
                    $pending = Http::acceptJson()
                        ->asJson()
                        ->timeout($timeout)
                        ->withToken($this->accessToken())
                        ->withHeaders(['Accept' => 'application/json']);
                    $response = match (strtoupper($method)) {
                        'GET' => $pending->get($url),
                        'POST' => $pending->post($url, $body ?? []),
                        default => throw new DomainException('Unsupported Pathao HTTP method.', 500, 'pathao_http_method'),
                    };
                }

                if ($response->status() === 429 && $attempt < $maxAttempts) {
                    $this->sleepBackoff($backoff, $attempt);
                    continue;
                }

                return $this->decode($response);
            } catch (ConnectionException $e) {
                $lastException = $e;
                Log::warning('pathao.http.timeout', [
                    'attempt' => $attempt,
                    'path' => $path,
                    // Never log tokens, passwords, or recipient PII.
                ]);
                if ($attempt >= $maxAttempts) {
                    break;
                }
                $this->sleepBackoff($backoff, $attempt);
            }
        }

        throw new DomainException('Pathao request timed out or could not connect.', 504, 'pathao_timeout', [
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

        if ($status === 429) {
            throw new DomainException('Pathao rate limit exceeded. Retry later.', 429, 'pathao_rate_limited', $json);
        }

        if ($status === 422) {
            throw new DomainException(
                (string) ($json['message'] ?? 'Pathao rejected the request.'),
                422,
                'pathao_validation_failed',
                $this->redact($json['errors'] ?? $json),
            );
        }

        if ($status >= 400) {
            throw new DomainException(
                (string) ($json['message'] ?? 'Pathao API request failed.'),
                $status >= 500 ? 502 : $status,
                'pathao_http_error',
                ['http_status' => $status, 'body' => $this->redact($json)],
            );
        }

        return $json;
    }

    /**
     * @param  array<string, mixed>  $token
     */
    private function storeTokenPair(string $cacheKey, array $token): string
    {
        $access = (string) $token['access_token'];
        $ttl = max(60, ((int) ($token['expires_in'] ?? 3600)) - 60);
        Cache::put($cacheKey, $access, $ttl);

        if (! empty($token['refresh_token']) && is_string($token['refresh_token'])) {
            Cache::put($cacheKey.'.refresh', $token['refresh_token'], now()->addDays(14));
        }

        return $access;
    }

    private function forgetTokens(): void
    {
        $cacheKey = 'shopmind.pathao.access_token.'.md5($this->baseUrl().'|'.(string) config('shopmind.shipping_providers.pathao.client_id'));
        Cache::forget($cacheKey);
        Cache::forget($cacheKey.'.refresh');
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
        $blocked = ['access_token', 'refresh_token', 'password', 'client_secret', 'recipient_phone', 'sender_phone', 'phone'];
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

    /**
     * @param  mixed  $data
     * @return list<array<string, mixed>>
     */
    private function listFromData(mixed $data): array
    {
        if (! is_array($data)) {
            return [];
        }

        if (array_is_list($data)) {
            /** @var list<array<string, mixed>> $data */
            return array_values(array_filter($data, 'is_array'));
        }

        foreach (['data', 'stores', 'cities', 'zones'] as $key) {
            if (isset($data[$key]) && is_array($data[$key])) {
                return $this->listFromData($data[$key]);
            }
        }

        return [];
    }
}
