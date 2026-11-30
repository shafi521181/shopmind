<?php

namespace App\Services\Ai;

use App\Exceptions\DomainException;
use App\Models\AiSession;
use App\Models\User;
use App\Services\Ai\Support\PromptInjectionGuard;
use App\Services\Ai\Support\ShoppingContext;

/**
 * Orchestrates shopping AI turns: intent → retrieval tools → grounded response.
 * Never invents catalog facts; never places orders/payments.
 */
class ShoppingAssistantService
{
    public function __construct(
        private readonly AiSessionService $sessions,
        private readonly AiProviderManager $providers,
        private readonly IntentExtractionService $intents,
        private readonly SemanticSearchService $search,
        private readonly RecommendationService $recommendations,
        private readonly ProductComparisonService $comparison,
        private readonly BuyingAdviceService $advice,
        private readonly ProductQaService $qa,
        private readonly SupportRoutingService $routing,
        private readonly PromptInjectionGuard $guard,
        private readonly AiUsageMonitor $usage,
        private readonly ShoppingContext $shoppingContext,
        private readonly LiveConversation $live,
    ) {}

    /**
     * @param  array{product_ids?: list<int>, product_id?: int, budget_minor?: int}  $options
     * @return array<string, mixed>
     */
    public function chat(AiSession $session, string $message, array $options = [], ?User $user = null): array
    {
        $this->sessions->assertAccessible($session, $user);
        $started = microtime(true);
        $inspected = $this->guard->inspect($message);

        $this->sessions->appendMessage(
            $session,
            'user',
            $inspected['sanitized'],
            ['injection_flagged' => $inspected['flagged']],
            null,
            null,
            null,
            false,
            null,
            $session->locale,
        );

        $extracted = $this->shoppingContext->apply(
            $session,
            $this->intents->extract($inspected['sanitized'], $session->locale ?? 'en', $session),
        );
        $intent = $extracted['intent'];

        $payload = match ($intent) {
            'compare' => $this->handleCompare($session, $options, $extracted),
            'recommend' => $this->recommendations->recommend($session, $inspected['sanitized'], [
                'budget_minor' => $options['budget_minor'] ?? $extracted['budget_minor'],
                'category' => $extracted['filters']['category'] ?? null,
                'brand' => $extracted['filters']['brand'] ?? null,
            ]),
            'advise' => $this->advice->advise($session, $inspected['sanitized'], [
                'budget_minor' => $options['budget_minor'] ?? $extracted['budget_minor'],
            ]),
            'product_qa' => $this->handleQa($options, $inspected['sanitized'], $session->locale ?? 'en'),
            'support_route' => $this->routing->route($session, $inspected['sanitized'], $user ?? $session->user),
            default => $this->search->search($inspected['sanitized'], $session->locale ?? 'en', $session, $user, $extracted),
        };

        $catalogMs = (int) ((microtime(true) - $started) * 1000);
        $providerStarted = microtime(true);
        $products = $this->publicProducts($payload);
        $decision = $this->live->decision($session);
        $liveModelCalled = false;
        $fallbackReason = $decision['fallback'];
        $sandboxResponse = null;
        $promptTokens = 0;
        $completionTokens = 0;
        $estimatedCost = null;
        $provider = $this->providers->driver('sandbox');

        if ($decision['use']) {
            try {
                $turn = $this->live->complete(
                    $session,
                    $this->sessions->contextWindow($session),
                    $products,
                    $session->locale ?? 'en',
                );
                $promptTokens = $turn['prompt_tokens'];
                $completionTokens = $turn['completion_tokens'];
                $estimatedCost = $turn['estimated_cost_minor'];
                $products = $turn['products'];
                $liveModelCalled = $turn['live_model_called'];
                $fallbackReason = $turn['fallback_reason'];
                $assistantText = $liveModelCalled
                    ? $turn['text']
                    : $this->deterministicText($payload, $session->locale ?? 'en');
                if ($liveModelCalled) {
                    $provider = $this->providers->driver('openai');
                }
            } catch (DomainException $exception) {
                $fallbackReason = $this->live->failureReason($exception);
                $assistantText = $this->deterministicText($payload, $session->locale ?? 'en');
                $liveModelCalled = false;
            }
        } else {
            $sandbox = $provider->complete($this->sessions->contextWindow($session), ['max_tokens' => 80]);
            $assistantText = $this->deterministicText($payload, $session->locale ?? 'en');
            $sandboxResponse = $sandbox['content'] ?? null;
        }
        $providerMs = (int) ((microtime(true) - $providerStarted) * 1000);

        $groundedIds = $this->collectProductIds(['products' => $products]);
        if ($groundedIds === []) {
            $groundedIds = $this->collectProductIds($payload);
        }
        $assistantMessage = $this->sessions->appendMessage(
            $session,
            'assistant',
            $assistantText,
            [
                'intent' => $intent,
                'forbids_order' => true,
                'forbids_payment' => true,
            ],
            [
                'intent' => $intent,
                'result' => $payload,
                'confidence_calibrated' => false,
                'provider_mode' => $liveModelCalled ? 'openai' : 'sandbox',
            ],
            $promptTokens,
            $completionTokens,
            $groundedIds !== [],
            $groundedIds,
            $session->locale,
        );

        $this->usage->log(
            'ai.chat',
            $provider->code(),
            $provider->isSandbox(),
            'ok',
            $session,
            $user,
            (int) ((microtime(true) - $started) * 1000),
            $promptTokens,
            $completionTokens,
            (bool) ($payload['used_catalog_fallback'] ?? false),
            $inspected['flagged'],
            [
                'intent' => $intent,
                'live_model_called' => $liveModelCalled,
                'fallback_reason' => $fallbackReason,
                'model' => $liveModelCalled ? config('shopmind.ai.openai.model') : null,
                'estimated_cost_minor' => $estimatedCost,
                'catalog_ms' => $catalogMs,
                'provider_ms' => $providerMs,
            ],
        );

        return [
            'session_token' => $session->session_token,
            'message_id' => $assistantMessage->id,
            'intent' => $intent,
            'message' => $assistantText,
            'products' => $products,
            'follow_ups' => $this->followUps($session->locale ?? 'en', $products === []),
            'error' => $payload['error'] ?? null,
            'structured' => $payload,
            'grounded_product_ids' => $groundedIds,
            'provider_mode' => $liveModelCalled ? 'openai' : 'sandbox',
            'live_model_called' => $liveModelCalled,
            'fallback_reason' => $fallbackReason,
            'usage' => [
                'model' => $liveModelCalled ? config('shopmind.ai.openai.model') : null,
                'prompt_tokens' => $promptTokens,
                'completion_tokens' => $completionTokens,
                'total_tokens' => $promptTokens + $completionTokens,
                'estimated_cost_minor' => $estimatedCost,
            ],
            'sandbox_response' => $sandboxResponse,
            'is_sandbox' => $provider->isSandbox(),
            'mode_label' => config('shopmind.ai.mode_label'),
            'confidence_calibrated' => false,
            'timing' => [
                'catalog_ms' => $catalogMs,
                'provider_ms' => $providerMs,
            ],
            'actions_forbidden' => [
                'place_order' => true,
                'initiate_payment' => true,
            ],
            'injection_flagged' => $inspected['flagged'],
        ];
    }

    /**
     * @return \Generator<int, string>
     */
    public function streamChat(AiSession $session, string $message, ?User $user = null): \Generator
    {
        $result = $this->chat($session, $message, [], $user);
        yield (string) ($result['message'] ?? '');
    }

    private function systemPrompt(AiSession $session): string
    {
        return implode("\n", [
            'You are ShopMind shopping assistant.',
            'Only discuss products that exist in the verified catalog payload.',
            'Never invent products, specs, prices, stock, reviews, or warranties.',
            'Never place orders or initiate payments.',
            'Locale: '.($session->locale ?? 'en'),
            'Confidence scores are ranking aids only — not calibrated probabilities.',
        ]);
    }

    /**
     * @param  array<string, mixed>  $options
     * @param  array<string, mixed>  $extracted
     * @return array<string, mixed>
     */
    private function handleCompare(AiSession $session, array $options, array $extracted): array
    {
        $ids = $options['product_ids'] ?? [];
        if (count($ids) < 2) {
            // Fall back to search so user can pick products — do not invent IDs.
            return $this->search->search(
                (string) ($extracted['filters']['q'] ?? 'compare'),
                $session->locale ?? 'en',
                $session,
            );
        }

        return $this->comparison->compare($ids);
    }

    /**
     * @param  array<string, mixed>  $options
     * @return array<string, mixed>
     */
    private function handleQa(array $options, string $question, string $locale): array
    {
        $productId = (int) ($options['product_id'] ?? 0);
        if ($productId < 1) {
            return [
                'error' => 'product_id_required',
                'message' => 'Product QA requires a published product_id. AI will not guess a product.',
            ];
        }

        return $this->qa->answer($productId, $question, $locale);
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return list<int>
     */
    private function collectProductIds(array $payload): array
    {
        $ids = [];
        foreach ($payload['products'] ?? [] as $p) {
            if (isset($p['id'])) {
                $ids[] = (int) $p['id'];
            }
        }
        foreach ($payload['recommendations'] ?? [] as $r) {
            if (isset($r['product']['id'])) {
                $ids[] = (int) $r['product']['id'];
            }
        }
        if (isset($payload['product']['id'])) {
            $ids[] = (int) $payload['product']['id'];
        }

        return array_values(array_unique(array_filter($ids)));
    }

    /**
     * Catalog sentence. The sandbox provider text is returned separately and is not this answer.
     *
     * @param  array<string, mixed>  $payload
     */
    private function deterministicText(array $payload, string $locale): string
    {
        if (! empty($payload['error'])) {
            return (string) ($payload['message'] ?? 'This request could not be grounded in the catalog.');
        }

        $products = $this->publicProducts($payload);
        $bangla = $locale === 'bn';
        if ($products === []) {
            return $bangla
                ? 'ক্যাটালগে এই শর্তে কোনো প্রকাশিত পণ্য পাওয়া যায়নি।'
                : 'No published products match this request.';
        }

        $names = collect($products)->pluck('title')->filter()->take(3)->implode(', ');
        $count = count($products);

        return $bangla
            ? "ক্যাটালগে {$count}টি প্রকাশিত পণ্য পাওয়া গেছে: {$names}। দাম ও স্টক ক্যাটালগ থেকে নেওয়া।"
            : "Found {$count} published products: {$names}. Prices and availability come from the catalog.";
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return list<array<string, mixed>>
     */
    private function publicProducts(array $payload): array
    {
        if (isset($payload['products']) && is_array($payload['products'])) {
            return array_values($payload['products']);
        }

        $cards = [];
        foreach ($payload['recommendations'] ?? [] as $row) {
            if (isset($row['product']) && is_array($row['product'])) {
                $cards[] = $row['product'];
            }
        }

        return $cards;
    }

    /**
     * @return list<string>
     */
    private function followUps(string $locale, bool $empty): array
    {
        if ($locale === 'bn') {
            return $empty
                ? ['অন্য নাম বা বাজেট দিয়ে খুঁজবেন?']
                : ['সাইজ বা রঙ বলবেন?', 'বাজেট আরও কম করবেন?'];
        }

        return $empty
            ? ['Try another name or budget.']
            : ['Tell me a size or color.', 'Narrow the budget?'];
    }
}
