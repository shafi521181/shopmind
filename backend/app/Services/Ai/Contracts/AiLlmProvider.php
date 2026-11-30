<?php

namespace App\Services\Ai\Contracts;

/**
 * Server-side LLM provider. Never expose API keys to the client.
 */
interface AiLlmProvider
{
    public function code(): string;

    public function isSandbox(): bool;

    public function isAvailable(): bool;

    /**
     * @param  list<array{role: string, content: string}>  $messages
     * @param  array{tools?: list<array<string, mixed>>, temperature?: float, max_tokens?: int}  $options
     * @return array{
     *   content: string,
     *   structured: ?array<string, mixed>,
     *   tool_calls: list<array{name: string, arguments: array<string, mixed>}>,
     *   prompt_tokens: int,
     *   completion_tokens: int,
     *   finish_reason: string
     * }
     */
    public function complete(array $messages, array $options = []): array;

    /**
     * Stream text deltas. Yields string chunks. Empty generator if unsupported.
     *
     * @param  list<array{role: string, content: string}>  $messages
     * @param  array<string, mixed>  $options
     * @return \Generator<int, string>
     */
    public function stream(array $messages, array $options = []): \Generator;
}
