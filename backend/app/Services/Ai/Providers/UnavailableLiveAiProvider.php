<?php

namespace App\Services\Ai\Providers;

use App\Exceptions\DomainException;
use App\Services\Ai\Contracts\AiLlmProvider;

class UnavailableLiveAiProvider implements AiLlmProvider
{
    public function code(): string
    {
        return 'openai_unavailable';
    }

    public function isSandbox(): bool
    {
        return true;
    }

    public function isAvailable(): bool
    {
        return false;
    }

    public function complete(array $messages, array $options = []): array
    {
        throw new DomainException(
            'Live AI provider is unavailable. Configure OPENAI_API_KEY or use sandbox.',
            503,
            'ai_provider_unavailable',
        );
    }

    public function stream(array $messages, array $options = []): \Generator
    {
        throw new DomainException(
            'Live AI provider is unavailable. Configure OPENAI_API_KEY or use sandbox.',
            503,
            'ai_provider_unavailable',
        );
    }
}
