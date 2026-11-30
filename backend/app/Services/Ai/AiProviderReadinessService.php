<?php

namespace App\Services\Ai;

use App\Services\Ai\Providers\OpenAiHttpClient;

/**
 * AI-LIVE-1 — readiness without exposing secrets or PII.
 *
 * States:
 * - MOCKED: sandbox / deterministic local path
 * - CONFIGURED: OpenAI credentials present (not live acceptance)
 * - AUTHORIZED: AI_LIVE_CALLS_AUTHORIZED=true
 * - LIVE_VERIFIED: reserved for human-authorized quality E2E (never auto-set)
 */
class AiProviderReadinessService
{
    public const STATE_MOCKED = 'MOCKED';

    public const STATE_CONFIGURED = 'CONFIGURED';

    public const STATE_AUTHORIZED = 'AUTHORIZED';

    public const STATE_LIVE_VERIFIED = 'LIVE_VERIFIED';

    public function __construct(
        private readonly OpenAiHttpClient $http,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function report(): array
    {
        $configured = $this->http->credentialsReady();
        $authorized = $this->http->liveAuthorized();
        $openaiState = self::STATE_MOCKED;
        if ($configured) {
            $openaiState = self::STATE_CONFIGURED;
        }
        if ($configured && $authorized) {
            $openaiState = self::STATE_AUTHORIZED;
        }

        return [
            'default_provider' => (string) config('shopmind.ai.default_provider', 'sandbox'),
            'live_calls_authorized' => $authorized,
            'live_verified_claim' => false,
            'openai' => [
                'readiness' => $openaiState,
                'credentials_ready' => $configured,
                'enabled' => (bool) config('shopmind.ai.openai.enabled', false),
                'authorized_for_live_calls' => $authorized,
                'live_verified' => false,
                'model' => (string) config('shopmind.ai.openai.model', 'gpt-4o-mini'),
                'embedding_model' => (string) config('shopmind.ai.search.openai_embedding_model', 'text-embedding-3-small'),
                'credential_env_keys' => [
                    'OPENAI_ENABLED',
                    'OPENAI_API_KEY',
                    'OPENAI_ORGANIZATION',
                    'OPENAI_MODEL',
                    'OPENAI_BASE_URL',
                    'AI_LIVE_CALLS_AUTHORIZED',
                    'AI_PROVIDER',
                ],
                'blockers' => $this->openaiBlockers($configured, $authorized),
            ],
            'features' => [
                $this->featureRow('shopping_assistant', 'Shopping Assistant', 'openai_optional', $openaiState, [
                    'Sandbox grounded catalog chat always works.',
                    'Live LLM text requires AUTHORIZED OpenAI.',
                ]),
                $this->featureRow('product_description', 'Product Description / SEO drafts', 'openai_optional', $openaiState, [
                    'Drafts always require pending_review — never auto-publish.',
                ]),
                $this->featureRow('semantic_embeddings', 'Semantic Embeddings', 'openai_optional', $this->embeddingState($openaiState), [
                    'Local deterministic embeddings remain default.',
                    'OpenAI embeddings only when AI_EMBEDDING_PROVIDER=openai + AUTHORIZED.',
                ]),
                $this->featureRow('review_summary', 'Review Summary', 'openai_optional', $this->reviewState($openaiState), [
                    'Local deterministic summarizer is default.',
                ]),
                $this->featureRow('visual_search', 'Visual Search', 'local_only', self::STATE_MOCKED, [
                    'Local histogram/edge fingerprints only.',
                    'Neural / CLIP provider capability not wired — remains unavailable.',
                ]),
                $this->featureRow('forecasting', 'Demand Forecasting', 'deterministic', self::STATE_MOCKED, [
                    'SMA baseline only — no external model required.',
                ]),
                $this->featureRow('fraud_scoring', 'Order Fraud Scoring', 'deterministic', self::STATE_MOCKED, [
                    'Ruleset triage only — never auto-reject; no external model.',
                ]),
            ],
            'cost_controls' => [
                'requests_per_minute' => (int) config('shopmind.ai.limits.requests_per_minute', 20),
                'token_budget_per_session' => (int) config('shopmind.ai.limits.token_budget_per_session', 8000),
                'max_output_tokens' => (int) config('shopmind.ai.openai.max_output_tokens', 400),
                'timeout_seconds' => (int) config('shopmind.ai.openai.timeout_seconds', 20),
                'pricing_configured' => is_numeric(config('shopmind.ai.pricing.input_per_million_minor'))
                    && is_numeric(config('shopmind.ai.pricing.output_per_million_minor')),
            ],
            'onboarding' => [
                'steps' => [
                    'Obtain OpenAI project API key (server env only).',
                    'Set OPENAI_ENABLED=true, OPENAI_API_KEY, OPENAI_MODEL, optional OPENAI_ORGANIZATION.',
                    'Keep AI_PROVIDER=sandbox until a witnessed drill; then set AI_PROVIDER=openai.',
                    'Set AI_LIVE_CALLS_AUTHORIZED=true only for authorized mocked/sandbox drills.',
                    'Configure AI_PRICE_*_PER_MILLION_MINOR for cost estimates in Admin usage.',
                    'Run quality evaluation datasets before claiming LIVE_VERIFIED.',
                ],
                'real_model_calls_disabled_until_authorized' => true,
            ],
            'notes' => [
                'MOCKED ≠ LIVE VERIFIED. Http::fake contract tests are not production quality acceptance.',
                'CONFIGURED means credentials exist — not that shopping answers were evaluated.',
                'AUTHORIZED requires AI_LIVE_CALLS_AUTHORIZED — still not LIVE_VERIFIED.',
                'LIVE_VERIFIED is only set after human-witnessed quality E2E evidence — currently false.',
                'Forecasting and fraud remain deterministic local implementations.',
                'Visual neural embeddings are capability-unsupported in this checkpoint.',
            ],
        ];
    }

    public function assertHttpAuthorized(): void
    {
        $this->http->assertLiveAuthorized();
    }

    /**
     * @param  list<string>  $notes
     * @return array<string, mixed>
     */
    private function featureRow(string $code, string $label, string $kind, string $readiness, array $notes): array
    {
        return [
            'code' => $code,
            'label' => $label,
            'kind' => $kind,
            'readiness' => $readiness,
            'live_verified' => false,
            'notes' => $notes,
        ];
    }

    private function embeddingState(string $openaiState): string
    {
        $provider = (string) config('shopmind.ai.search.embedding_provider', 'local');
        if ($provider !== 'openai') {
            return self::STATE_MOCKED;
        }

        return $openaiState;
    }

    private function reviewState(string $openaiState): string
    {
        $provider = (string) config('shopmind.ai.review_summary.provider', 'local');
        if ($provider !== 'openai') {
            return self::STATE_MOCKED;
        }

        return $openaiState;
    }

    /**
     * @return list<string>
     */
    private function openaiBlockers(bool $configured, bool $authorized): array
    {
        $blockers = [];
        if (! $configured) {
            $blockers[] = 'Missing OPENAI_ENABLED and/or OPENAI_API_KEY.';
        }
        if ($configured && ! $authorized) {
            $blockers[] = 'Credentials present but AI_LIVE_CALLS_AUTHORIZED is false.';
        }
        $blockers[] = 'Production quality evaluation UNVERIFIED — LIVE_VERIFIED never auto-claimed.';

        return $blockers;
    }
}
