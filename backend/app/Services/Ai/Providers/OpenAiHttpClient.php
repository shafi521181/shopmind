<?php

namespace App\Services\Ai\Providers;

use App\Exceptions\DomainException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Shared server-side OpenAI HTTP client (AI-LIVE-1).
 * Never logs API keys, prompts with PII, payment details, or raw customer payloads.
 */
class OpenAiHttpClient
{
    public function assertLiveAuthorized(): void
    {
        if (! (bool) config('shopmind.ai.live_calls_authorized', false)) {
            throw new DomainException(
                'Live AI HTTP calls are not authorized. Keep AI_LIVE_CALLS_AUTHORIZED=false until an approved drill.',
                503,
                'ai_live_calls_not_authorized',
            );
        }

        if (! (bool) config('shopmind.ai.openai.enabled', false) || ! filled(config('shopmind.ai.openai.api_key'))) {
            throw new DomainException(
                'OpenAI credentials are missing. Set OPENAI_ENABLED and OPENAI_API_KEY on the server.',
                503,
                'ai_provider_unavailable',
            );
        }
    }

    public function credentialsReady(): bool
    {
        return (bool) config('shopmind.ai.openai.enabled', false)
            && filled(config('shopmind.ai.openai.api_key'));
    }

    public function liveAuthorized(): bool
    {
        return (bool) config('shopmind.ai.live_calls_authorized', false);
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public function chatCompletions(array $payload): array
    {
        return $this->request('POST', '/chat/completions', $payload);
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public function embeddings(array $payload): array
    {
        return $this->request('POST', '/embeddings', $payload);
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public function request(string $method, string $path, array $payload): array
    {
        $this->assertLiveAuthorized();

        $base = rtrim((string) config('shopmind.ai.openai.base_url', 'https://api.openai.com/v1'), '/');
        $timeout = max(1, (int) config('shopmind.ai.openai.timeout_seconds', 20));
        $maxAttempts = max(1, (int) config('shopmind.ai.openai.max_retries', 2) + 1);
        $backoff = config('shopmind.ai.openai.retry_backoff_ms', [200, 500, 1000]);
        $url = $base.$path;
        $attempt = 0;
        $lastError = null;

        while ($attempt < $maxAttempts) {
            $attempt++;
            try {
                $pending = Http::withToken((string) config('shopmind.ai.openai.api_key'))
                    ->acceptJson()
                    ->asJson()
                    ->timeout($timeout)
                    ->withHeaders(array_filter([
                        'OpenAI-Organization' => config('shopmind.ai.openai.organization') ?: null,
                    ]));

                $response = match (strtoupper($method)) {
                    'POST' => $pending->post($url, $payload),
                    'GET' => $pending->get($url, $payload),
                    default => throw new DomainException('Unsupported OpenAI HTTP method.', 500, 'ai_provider_http_method'),
                };

                $status = $response->status();
                if ($status === 429 && $attempt < $maxAttempts) {
                    $this->sleepBackoff($backoff, $attempt);
                    continue;
                }

                if ($response->successful()) {
                    $json = $response->json();
                    if (! is_array($json)) {
                        throw new DomainException('OpenAI returned an invalid response.', 502, 'ai_provider_invalid_response');
                    }

                    return $json;
                }

                if (in_array($status, [401, 403], true)) {
                    Log::warning('openai.http.auth_failed', ['status' => $status, 'path' => $path]);
                    throw new DomainException('OpenAI credentials were rejected.', 502, 'ai_provider_invalid_credentials');
                }
                if ($status === 429) {
                    throw new DomainException('OpenAI rate limit reached.', 429, 'ai_provider_rate_limited');
                }
                if ($status === 422 || $status === 400) {
                    throw new DomainException(
                        'OpenAI rejected the request.',
                        422,
                        'ai_provider_validation_failed',
                        ['http_status' => $status],
                    );
                }

                $lastError = 'http_'.$status;
                Log::warning('openai.http.failed', ['status' => $status, 'path' => $path, 'attempt' => $attempt]);
                if ($attempt >= $maxAttempts || $status < 500) {
                    throw new DomainException('OpenAI request failed.', $status >= 500 ? 502 : $status, 'ai_provider_http_error', [
                        'http_status' => $status,
                    ]);
                }
                $this->sleepBackoff($backoff, $attempt);
            } catch (DomainException $e) {
                throw $e;
            } catch (ConnectionException $e) {
                $lastError = $e::class;
                Log::warning('openai.http.timeout', ['path' => $path, 'attempt' => $attempt]);
                if ($attempt >= $maxAttempts) {
                    throw new DomainException('OpenAI request timed out.', 504, 'ai_provider_timeout', [
                        'attempts' => $attempt,
                    ]);
                }
                $this->sleepBackoff($backoff, $attempt);
            } catch (\Throwable $e) {
                $lastError = $e::class;
                Log::warning('openai.http.error', ['path' => $path, 'attempt' => $attempt, 'error_class' => $e::class]);
                if ($attempt >= $maxAttempts) {
                    break;
                }
                $this->sleepBackoff($backoff, $attempt);
            }
        }

        throw new DomainException('OpenAI request failed.', 504, 'ai_provider_timeout', [
            'attempts' => $attempt,
            'error_class' => $lastError,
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
}
