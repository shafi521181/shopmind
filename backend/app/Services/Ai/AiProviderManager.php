<?php

namespace App\Services\Ai;

use App\Services\Ai\Contracts\AiLlmProvider;
use App\Services\Ai\Providers\OpenAiProvider;
use App\Services\Ai\Providers\SandboxAiProvider;
use App\Services\Ai\Providers\UnavailableLiveAiProvider;

class AiProviderManager
{
    public function driver(?string $code = null): AiLlmProvider
    {
        $code = $code ?? (string) config('shopmind.ai.default_provider', 'sandbox');

        return match ($code) {
            'sandbox' => app(SandboxAiProvider::class),
            'openai' => $this->openaiOrUnavailable(),
            default => app(SandboxAiProvider::class),
        };
    }

    public function preferred(): AiLlmProvider
    {
        $configured = (string) config('shopmind.ai.default_provider', 'sandbox');
        if ($configured === 'openai') {
            $openai = app(OpenAiProvider::class);
            if ($openai->isAvailable() && config('shopmind.ai.live_calls_authorized')) {
                return $openai;
            }

            // Fall back to sandbox rather than failing shopping UX.
            return app(SandboxAiProvider::class);
        }

        return app(SandboxAiProvider::class);
    }

    private function openaiOrUnavailable(): AiLlmProvider
    {
        $openai = app(OpenAiProvider::class);
        // Availability is credentials-only; LiveConversation / OpenAiHttpClient enforce AI_LIVE_CALLS_AUTHORIZED.
        return $openai->isAvailable() ? $openai : new UnavailableLiveAiProvider;
    }
}
