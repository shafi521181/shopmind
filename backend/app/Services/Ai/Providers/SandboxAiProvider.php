<?php

namespace App\Services\Ai\Providers;

use App\Services\Ai\Contracts\AiLlmProvider;

/**
 * Deterministic sandbox LLM — no external calls, no invented catalog facts.
 * Orchestrator still grounds all product references via MySQL.
 */
class SandboxAiProvider implements AiLlmProvider
{
    public function code(): string
    {
        return 'sandbox';
    }

    public function isSandbox(): bool
    {
        return true;
    }

    public function isAvailable(): bool
    {
        return true;
    }

    public function complete(array $messages, array $options = []): array
    {
        $lastUser = collect($messages)->reverse()->firstWhere('role', 'user');
        $text = (string) ($lastUser['content'] ?? '');
        $locale = str_contains($text, 'বাংলা') || preg_match('/[\x{0980}-\x{09FF}]/u', $text) ? 'bn' : 'en';

        $content = $locale === 'bn'
            ? 'আমি শুধু ক্যাটালগে থাকা পণ্য থেকে সাহায্য করতে পারি। দাম ও স্পেক MySQL থেকে যাচাই করা হয় — আমি নতুন পণ্য তৈরি করি না।'
            : 'I can only help using products that exist in the catalog. Prices and specs are verified from MySQL — I do not invent products.';

        return [
            'content' => '['.config('shopmind.ai.mode_label').'] '.$content,
            'structured' => [
                'intent_hint' => $this->hintIntent($text),
                'locale' => $locale,
                'confidence_calibrated' => false,
            ],
            'tool_calls' => [
                [
                    'name' => 'catalog_search',
                    'arguments' => [
                        'q' => mb_substr($text, 0, 200),
                    ],
                ],
            ],
            'prompt_tokens' => 0,
            'completion_tokens' => 0,
            'finish_reason' => 'stop',
        ];
    }

    public function stream(array $messages, array $options = []): \Generator
    {
        $result = $this->complete($messages, $options);
        $chunks = str_split($result['content'], 40);
        foreach ($chunks as $chunk) {
            yield $chunk;
        }
    }

    private function hintIntent(string $text): string
    {
        $lower = mb_strtolower($text);
        if (str_contains($lower, 'compare') || str_contains($lower, 'তুলনা')) {
            return 'compare';
        }
        if (str_contains($lower, 'recommend') || str_contains($lower, 'suggest') || str_contains($lower, 'সাজেস্ট')) {
            return 'recommend';
        }
        if (str_contains($lower, 'budget') || str_contains($lower, 'under') || str_contains($lower, 'বাজেট')) {
            return 'advise';
        }
        if (str_contains($lower, 'support') || str_contains($lower, 'help desk') || str_contains($lower, 'সহায়তা')) {
            return 'support_route';
        }

        return 'search';
    }
}
