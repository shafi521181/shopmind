<?php

namespace App\Services\Ai\Providers;

use App\Exceptions\DomainException;
use App\Services\Ai\Contracts\AiLlmProvider;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * OpenAI Chat Completions — server-side only.
 * Live HTTP requires OPENAI credentials + AI_LIVE_CALLS_AUTHORIZED.
 */
class OpenAiProvider implements AiLlmProvider
{
    public function __construct(
        private readonly OpenAiHttpClient $http,
    ) {}

    public function code(): string
    {
        return 'openai';
    }

    public function isSandbox(): bool
    {
        return false;
    }

    public function isAvailable(): bool
    {
        return $this->http->credentialsReady();
    }

    public function complete(array $messages, array $options = []): array
    {
        if (! $this->isAvailable()) {
            throw new DomainException('OpenAI provider is not configured.', 503, 'ai_provider_unavailable');
        }

        $model = (string) ($options['model'] ?? config('shopmind.ai.openai.model', 'gpt-4o-mini'));
        $maxTokens = (int) ($options['max_tokens'] ?? config('shopmind.ai.openai.max_output_tokens', 400));
        $maxTokens = max(16, min(4000, $maxTokens));

        $payload = [
            'model' => $model,
            'messages' => $messages,
            'temperature' => $options['temperature'] ?? 0.2,
            'max_tokens' => $maxTokens,
        ];
        if (! empty($options['tools'])) {
            $payload['tools'] = $options['tools'];
        }
        if (! empty($options['response_format'])) {
            $payload['response_format'] = $options['response_format'];
        }

        $response = $this->http->chatCompletions($payload);
        if (! isset($response['choices'][0]) || ! is_array($response['choices'][0])) {
            throw new DomainException('OpenAI returned an invalid response.', 502, 'ai_provider_invalid_response');
        }
        $choice = $response['choices'][0];
        $message = $choice['message'] ?? [];
        $toolCalls = [];
        foreach ($message['tool_calls'] ?? [] as $call) {
            $args = json_decode((string) ($call['function']['arguments'] ?? '{}'), true);
            $toolCalls[] = [
                'id' => (string) ($call['id'] ?? ''),
                'name' => (string) ($call['function']['name'] ?? ''),
                'arguments' => is_array($args) ? $args : [],
            ];
        }

        $content = (string) ($message['content'] ?? '');
        $structured = null;
        if ($content !== '' && str_starts_with(trim($content), '{')) {
            $decoded = json_decode($content, true);
            if (is_array($decoded)) {
                $structured = $decoded;
            }
        }

        return [
            'content' => $content,
            'structured' => $structured,
            'tool_calls' => $toolCalls,
            'prompt_tokens' => (int) ($response['usage']['prompt_tokens'] ?? 0),
            'completion_tokens' => (int) ($response['usage']['completion_tokens'] ?? 0),
            'finish_reason' => (string) ($choice['finish_reason'] ?? 'stop'),
        ];
    }

    public function stream(array $messages, array $options = []): \Generator
    {
        // Streaming still requires live authorization; falls back to complete() chunks.
        $this->http->assertLiveAuthorized();

        if (! $this->isAvailable()) {
            throw new DomainException('OpenAI provider is not configured.', 503, 'ai_provider_unavailable');
        }

        try {
            $payload = [
                'model' => (string) ($options['model'] ?? config('shopmind.ai.openai.model', 'gpt-4o-mini')),
                'messages' => $messages,
                'stream' => true,
                'temperature' => $options['temperature'] ?? 0.2,
                'max_tokens' => $options['max_tokens'] ?? (int) config('shopmind.ai.openai.max_output_tokens', 400),
            ];

            $base = rtrim((string) config('shopmind.ai.openai.base_url'), '/');
            $timeout = (int) config('shopmind.ai.openai.timeout_seconds', 20);
            $response = Http::withToken((string) config('shopmind.ai.openai.api_key'))
                ->timeout($timeout)
                ->withHeaders(array_filter([
                    'OpenAI-Organization' => config('shopmind.ai.openai.organization') ?: null,
                ]))
                ->withOptions(['stream' => true])
                ->post($base.'/chat/completions', $payload);

            if (! $response->successful()) {
                $full = $this->complete($messages, $options);
                yield $full['content'];

                return;
            }

            $body = $response->toPsrResponse()->getBody();
            $buffer = '';
            while (! $body->eof()) {
                $buffer .= $body->read(1024);
                while (($pos = strpos($buffer, "\n")) !== false) {
                    $line = trim(substr($buffer, 0, $pos));
                    $buffer = substr($buffer, $pos + 1);
                    if (! str_starts_with($line, 'data:')) {
                        continue;
                    }
                    $data = trim(substr($line, 5));
                    if ($data === '[DONE]') {
                        return;
                    }
                    $json = json_decode($data, true);
                    $delta = $json['choices'][0]['delta']['content'] ?? null;
                    if (is_string($delta) && $delta !== '') {
                        yield $delta;
                    }
                }
            }
        } catch (\Throwable $e) {
            Log::warning('openai_stream_fallback', ['exception' => $e::class]);
            $full = $this->complete($messages, $options);
            yield $full['content'];
        }
    }
}
