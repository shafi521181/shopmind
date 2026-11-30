<?php

namespace App\Services\Catalog;

use App\Exceptions\DomainException;
use App\Models\Product;
use App\Models\User;
use App\Services\Ai\AiFeatureGate;
use App\Services\Ai\AiUsageMonitor;
use App\Services\Ai\Providers\OpenAiHttpClient;
use App\Services\Ai\Providers\OpenAiProvider;
use App\Services\Audit\AuditLogger;

/**
 * PIM AI assist — drafts only; never publishes without staff approval.
 * Live OpenAI path requires AI_LIVE_CALLS_AUTHORIZED + credentials.
 */
class ProductAiAssistService
{
    public function __construct(
        private readonly AuditLogger $audit,
        private readonly AiFeatureGate $features,
        private readonly OpenAiHttpClient $http,
        private readonly OpenAiProvider $llm,
        private readonly AiUsageMonitor $usage,
    ) {}

    /**
     * @return array{available: bool, provider: string, reason?: string, suggestion?: array<string, mixed>}
     */
    public function suggest(Product $product, string $kind, ?User $actor = null, ?string $ip = null): array
    {
        if (! $this->features->enabled('catalog_ai_enabled')) {
            return [
                'available' => false,
                'provider' => 'sandbox',
                'model_called' => false,
                'reason' => 'Catalog AI drafts are turned off.',
            ];
        }

        $provider = (string) config('shopmind.ai.default_provider', 'sandbox');
        $openaiEnabled = (bool) config('shopmind.ai.openai.enabled', false);
        $hasKey = filled(config('shopmind.ai.openai.api_key'));
        $authorized = $this->http->liveAuthorized();

        if ($provider === 'openai' && (! $openaiEnabled || ! $hasKey)) {
            return [
                'available' => false,
                'provider' => 'openai',
                'model_called' => false,
                'reason' => 'OpenAI credentials are unavailable. Set OPENAI_ENABLED=true and OPENAI_API_KEY, or use sandbox provider.',
            ];
        }

        $useLive = $provider === 'openai' && $openaiEnabled && $hasKey && $authorized;
        $suggestion = null;
        $modelCalled = false;
        $usedProvider = 'sandbox';

        if ($useLive) {
            try {
                $suggestion = $this->liveSuggest($product, $kind);
                $modelCalled = true;
                $usedProvider = 'openai';
            } catch (DomainException $e) {
                // Safe failure: fall back to deterministic draft; never publish.
                $suggestion = $this->sandboxSuggest($product, $kind);
                $this->usage->log(
                    endpoint: 'catalog.ai_suggest',
                    provider: 'openai',
                    isSandbox: false,
                    status: 'fallback',
                    user: $actor,
                    usedFallback: true,
                    meta: ['error_code' => $e->errorCode(), 'kind' => $kind, 'product_id' => $product->id],
                );
            }
        } else {
            if ($provider === 'openai' && $hasKey && ! $authorized) {
                // Credentials present but live unauthorized — still return sandbox draft.
            }
            $suggestion = $this->sandboxSuggest($product, $kind);
        }

        $product->forceFill([
            'ai_description_draft' => $kind === 'description' ? ($suggestion['description'] ?? $product->ai_description_draft) : $product->ai_description_draft,
            'ai_seo_draft' => $kind === 'seo' ? json_encode($suggestion) : $product->ai_seo_draft,
            'ai_content_status' => 'pending_review',
            // Never auto-publish AI copy.
            'status' => $product->status,
        ])->save();

        $this->audit->record(
            action: 'catalog.product.ai_suggestion',
            subject: $product,
            before: null,
            after: [
                'kind' => $kind,
                'provider' => $usedProvider,
                'model_called' => $modelCalled,
                'status' => 'pending_review',
            ],
            actor: $actor,
            ipAddress: $ip,
            correlationId: null,
        );

        if ($modelCalled) {
            $this->usage->log(
                endpoint: 'catalog.ai_suggest',
                provider: 'openai',
                isSandbox: false,
                status: 'ok',
                user: $actor,
                meta: ['kind' => $kind, 'product_id' => $product->id],
            );
        }

        return [
            'available' => true,
            'provider' => $usedProvider,
            'model_called' => $modelCalled,
            'suggestion' => $suggestion,
            'ai_content_status' => 'pending_review',
            'requires_human_review' => true,
            'published' => false,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function sandboxSuggest(Product $product, string $kind): array
    {
        $name = $product->name;
        $category = $product->category?->name ?? 'General';
        $brand = $product->brand?->name ?? 'ShopMind';
        $summary = trim((string) ($product->summary ?: ''));

        if ($kind === 'seo') {
            return [
                'seo_title' => mb_substr("{$brand} {$name} | Buy Online", 0, 60),
                'seo_description' => mb_substr(
                    $summary !== ''
                        ? $summary
                        : "Shop {$name} from {$brand} in {$category}. Check specs, pricing, and availability on ShopMind AI.",
                    0,
                    160,
                ),
                'seo_keywords' => implode(', ', array_filter([$name, $brand, $category, 'buy online'])),
                'requires_human_review' => true,
            ];
        }

        $body = $summary !== '' ? $summary."\n\n" : '';
        $body .= "{$name} by {$brand} is listed under {$category}. "
            .'Review this draft carefully before publishing — AI-assisted copy must be approved by catalog staff.';

        return [
            'description' => $body,
            'summary' => mb_substr("{$brand} {$name} — {$category}", 0, 180),
            'requires_human_review' => true,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function liveSuggest(Product $product, string $kind): array
    {
        $facts = [
            'name' => $product->name,
            'brand' => $product->brand?->name,
            'category' => $product->category?->name,
            'summary' => mb_substr((string) ($product->summary ?? ''), 0, 500),
            // Never send price/stock as inventable marketing claims beyond catalog facts.
            'sku_count' => $product->variants()->count(),
        ];

        $schema = $kind === 'seo'
            ? 'Return JSON keys: seo_title, seo_description, seo_keywords (string).'
            : 'Return JSON keys: description, summary.';

        $completion = $this->llm->complete([
            [
                'role' => 'system',
                'content' => 'You draft catalog copy for merchant review only. '
                    .'Use only the provided product facts. Do not invent warranty, delivery, stock, or payment claims. '
                    .'Do not include customer PII. '.$schema.' Keep requires_human_review implied.',
            ],
            [
                'role' => 'user',
                'content' => json_encode(['kind' => $kind, 'product' => $facts], JSON_UNESCAPED_UNICODE),
            ],
        ], [
            'temperature' => 0.3,
            'max_tokens' => 600,
            'response_format' => ['type' => 'json_object'],
        ]);

        $structured = $completion['structured'];
        if (! is_array($structured)) {
            throw new DomainException('OpenAI catalog draft was not valid JSON.', 502, 'ai_provider_invalid_response');
        }

        if ($kind === 'seo') {
            $title = trim((string) ($structured['seo_title'] ?? ''));
            $desc = trim((string) ($structured['seo_description'] ?? ''));
            if ($title === '' || $desc === '') {
                throw new DomainException('OpenAI SEO draft failed validation.', 502, 'ai_provider_invalid_response');
            }

            return [
                'seo_title' => mb_substr($title, 0, 70),
                'seo_description' => mb_substr($desc, 0, 180),
                'seo_keywords' => mb_substr(trim((string) ($structured['seo_keywords'] ?? '')), 0, 200),
                'requires_human_review' => true,
            ];
        }

        $description = trim((string) ($structured['description'] ?? ''));
        if ($description === '') {
            throw new DomainException('OpenAI description draft failed validation.', 502, 'ai_provider_invalid_response');
        }

        return [
            'description' => mb_substr($description, 0, 5000),
            'summary' => mb_substr(trim((string) ($structured['summary'] ?? $product->name)), 0, 180),
            'requires_human_review' => true,
        ];
    }
}
