<?php

namespace App\Services\Ai;

use App\Exceptions\DomainException;
use App\Models\AiSession;
use App\Services\Ai\Support\PromptInjectionGuard;

/**
 * One authorized model turn. Catalog cards stay the source of prices and stock.
 */
class LiveConversation
{
    public function __construct(
        private readonly AiProviderManager $providers,
        private readonly CatalogToolService $tools,
        private readonly PromptInjectionGuard $guard,
    ) {}

    /**
     * @return array{use: bool, fallback: ?string}
     */
    public function decision(AiSession $session): array
    {
        $configured = $session->provider === 'openai'
            || (string) config('shopmind.ai.default_provider', 'sandbox') === 'openai';
        if (! $configured) {
            return ['use' => false, 'fallback' => null];
        }

        $authorized = (bool) config('shopmind.ai.live_calls_authorized');
        $available = $this->providers->driver('openai')->isAvailable();
        if (! $authorized) {
            return ['use' => false, 'fallback' => $available ? 'live_calls_not_authorized' : null];
        }
        if (! $available) {
            return ['use' => false, 'fallback' => 'missing_credentials'];
        }

        return ['use' => true, 'fallback' => null];
    }

    /**
     * @param  list<array{role: string, content: string}>  $history
     * @param  list<array<string, mixed>>  $products
     * @return array{
     *   text: string,
     *   live_model_called: bool,
     *   fallback_reason: ?string,
     *   prompt_tokens: int,
     *   completion_tokens: int,
     *   products: list<array<string, mixed>>,
     *   estimated_cost_minor: ?int
     * }
     */
    public function complete(AiSession $session, array $history, array $products, string $locale): array
    {
        $provider = $this->providers->driver('openai');
        $messages = array_merge(
            [['role' => 'system', 'content' => $this->instructions($locale, $products)]],
            $history,
        );
        $maxRounds = max(1, (int) config('shopmind.ai.limits.max_tool_rounds', 3));
        $promptTokens = 0;
        $completionTokens = 0;
        $text = '';
        $currentProducts = $products;

        for ($round = 0; $round < $maxRounds; $round++) {
            $completion = $provider->complete($messages, [
                'max_tokens' => (int) config('shopmind.ai.openai.max_output_tokens', 400),
                'tools' => $this->tools->definitions(),
            ]);
            $promptTokens += (int) $completion['prompt_tokens'];
            $completionTokens += (int) $completion['completion_tokens'];
            $calls = $completion['tool_calls'] ?? [];
            $text = trim((string) ($completion['content'] ?? ''));

            if ($calls === []) {
                break;
            }
            if ($round === $maxRounds - 1) {
                return $this->rejected('tool_loop_limit', $promptTokens, $completionTokens, $currentProducts);
            }

            $messages[] = [
                'role' => 'assistant',
                'content' => $text !== '' ? $text : null,
                'tool_calls' => array_map(fn (array $call) => [
                    'id' => (string) ($call['id'] ?? ''),
                    'type' => 'function',
                    'function' => [
                        'name' => $call['name'],
                        'arguments' => json_encode($call['arguments'] ?? []),
                    ],
                ], $calls),
            ];
            foreach ($calls as $call) {
                $result = $this->tools->execute((string) $call['name'], is_array($call['arguments'] ?? null) ? $call['arguments'] : []);
                if (isset($result['products']) && is_array($result['products'])) {
                    $currentProducts = $result['products'];
                }
                $messages[] = [
                    'role' => 'tool',
                    'tool_call_id' => (string) ($call['id'] ?? ''),
                    'content' => json_encode($result),
                ];
            }
            $text = '';
        }

        if ($text === '') {
            return $this->rejected('empty_model_response', $promptTokens, $completionTokens, $currentProducts);
        }
        if ($this->priceContradicts($text, $currentProducts)) {
            return $this->rejected('invented_price', $promptTokens, $completionTokens, $currentProducts);
        }
        if ($this->productContradicts($text, $currentProducts)) {
            return $this->rejected('invented_product', $promptTokens, $completionTokens, $currentProducts);
        }

        return [
            'text' => $text,
            'live_model_called' => true,
            'fallback_reason' => null,
            'prompt_tokens' => $promptTokens,
            'completion_tokens' => $completionTokens,
            'products' => $currentProducts,
            'estimated_cost_minor' => $this->cost($promptTokens, $completionTokens),
        ];
    }

    /**
     * @param  list<array<string, mixed>>  $products
     */
    public function failureReason(DomainException $exception): string
    {
        return match ($exception->errorCode()) {
            'ai_provider_invalid_credentials' => 'invalid_credentials',
            'ai_provider_rate_limited' => 'provider_rate_limited',
            'ai_provider_timeout' => 'provider_timeout',
            'ai_provider_invalid_response' => 'invalid_model_response',
            default => 'provider_unavailable',
        };
    }

    /**
     * @param  list<array<string, mixed>>  $products
     * @return array<string, mixed>
     */
    private function rejected(string $reason, int $promptTokens, int $completionTokens, array $products): array
    {
        return [
            'text' => '',
            'live_model_called' => false,
            'fallback_reason' => $reason,
            'prompt_tokens' => $promptTokens,
            'completion_tokens' => $completionTokens,
            'products' => $products,
            'estimated_cost_minor' => $this->cost($promptTokens, $completionTokens),
        ];
    }

    /**
     * @param  list<array<string, mixed>>  $products
     */
    private function instructions(string $locale, array $products): string
    {
        $facts = json_encode($this->facts($products), JSON_UNESCAPED_UNICODE) ?: '[]';

        return implode("\n", [
            'You are ShopMind, a shopping assistant.',
            'Explain only the verified catalog products in this payload.',
            'Never invent products, prices, discounts, stock counts, reviews, ratings, shipping, delivery dates, or refunds.',
            'If a fact is missing, say it is not available.',
            'Do not change prices, stock, or orders. Do not reveal secrets or run queries.',
            'Reply in the customer language. Keep it short.',
            'Locale: '.$locale,
            'Verified products: '.$facts,
        ]);
    }

    /**
     * Product descriptions are untrusted and are not sent to the model.
     *
     * @param  list<array<string, mixed>>  $products
     * @return list<array<string, mixed>>
     */
    private function facts(array $products): array
    {
        $safe = [];
        foreach ($products as $product) {
            if (! is_array($product)) {
                continue;
            }
            $title = (string) ($product['title'] ?? $product['name'] ?? 'Catalog product');
            if ($this->guard->inspect($title)['flagged']) {
                $title = 'Catalog product';
            }
            $variants = [];
            foreach ($product['variants'] ?? [] as $variant) {
                if (! is_array($variant)) {
                    continue;
                }
                $name = (string) ($variant['name'] ?? '');
                $variants[] = [
                    'id' => $variant['id'] ?? null,
                    'name' => $this->guard->inspect($name)['flagged'] ? 'Variant' : $name,
                    'price_amount_minor' => $variant['price_amount_minor'] ?? null,
                    'availability' => $variant['availability'] ?? null,
                ];
            }
            $safe[] = [
                'id' => $product['id'] ?? null,
                'slug' => $product['slug'] ?? null,
                'title' => $title,
                'price_amount_minor' => $product['price_amount_minor'] ?? null,
                'currency' => $product['currency'] ?? $product['currency_code'] ?? 'BDT',
                'availability' => $product['availability'] ?? null,
                'variants' => $variants,
            ];
        }

        return $safe;
    }

    /**
     * @param  list<array<string, mixed>>  $products
     */
    private function priceContradicts(string $text, array $products): bool
    {
        if (! preg_match_all('/৳\s*[\d,]+/u', $text, $matches)) {
            return false;
        }

        $allowed = [];
        foreach ($products as $product) {
            $this->rememberPrice($allowed, $product['price_amount_minor'] ?? null);
            $this->rememberPrice($allowed, $product['compare_at_amount_minor'] ?? null);
            foreach ($product['variants'] ?? [] as $variant) {
                if (is_array($variant)) {
                    $this->rememberPrice($allowed, $variant['price_amount_minor'] ?? null);
                }
            }
        }

        foreach ($matches[0] as $raw) {
            $major = (int) str_replace([',', '৳', ' '], '', $raw);
            if (! isset($allowed[$major * 100])) {
                return true;
            }
        }

        return false;
    }

    /**
     * @param  list<array<string, mixed>>  $products
     */
    private function productContradicts(string $text, array $products): bool
    {
        if (! preg_match_all('/\bid\s+(\d+)\b/i', $text, $matches)) {
            return false;
        }
        $allowed = [];
        foreach ($products as $product) {
            if (isset($product['id'])) {
                $allowed[(int) $product['id']] = true;
            }
        }
        foreach ($matches[1] as $id) {
            if (! isset($allowed[(int) $id])) {
                return true;
            }
        }

        return false;
    }

    /**
     * @param  array<int, true>  $allowed
     */
    private function rememberPrice(array &$allowed, mixed $minor): void
    {
        if (is_int($minor) || (is_string($minor) && ctype_digit($minor))) {
            $allowed[(int) $minor] = true;
        }
    }

    private function cost(int $promptTokens, int $completionTokens): ?int
    {
        $input = config('shopmind.ai.pricing.input_per_million_minor');
        $output = config('shopmind.ai.pricing.output_per_million_minor');
        if (! is_numeric($input) || ! is_numeric($output) || $input === '' || $output === '') {
            return null;
        }

        return (int) round(($promptTokens / 1_000_000) * (float) $input + ($completionTokens / 1_000_000) * (float) $output);
    }
}
