<?php

namespace App\Services\Ai;

use App\Exceptions\DomainException;
use App\Models\AiMessage;
use App\Models\AiSession;
use App\Models\User;
use App\Support\Shopper;
use Illuminate\Support\Str;

class AiSessionService
{
    public function start(?User $user, string $purpose = 'shopping_assistant', string $locale = 'en', ?string $provider = null): AiSession
    {
        $locale = in_array($locale, config('shopmind.ai.locales', ['en', 'bn']), true)
            ? $locale
            : config('shopmind.ai.default_locale', 'en');

        $manager = app(AiProviderManager::class);
        $llm = $provider ? $manager->driver($provider) : $manager->preferred();
        if (! $llm->isAvailable()) {
            $llm = $manager->driver('sandbox');
        }
        $owner = Shopper::customer($user);

        return AiSession::query()->create([
            'session_token' => (string) Str::uuid(),
            'user_id' => $owner?->id,
            'locale' => $locale,
            'status' => 'active',
            'purpose' => $purpose,
            'provider' => $llm->code(),
            'is_sandbox' => $llm->isSandbox(),
            'token_budget' => (int) config('shopmind.ai.limits.token_budget_per_session', 8000),
            'tokens_used' => 0,
            'message_count' => 0,
            'last_activity_at' => now(),
            'context' => [
                'constraints' => [
                    'no_invented_products' => true,
                    'no_orders_without_user_action' => true,
                    'no_payments_without_user_action' => true,
                    'confidence_calibrated' => (bool) config('shopmind.ai.confidence_is_calibrated', false),
                ],
            ],
        ]);
    }

    public function findByToken(string $token): AiSession
    {
        $session = AiSession::query()->where('session_token', $token)->first();
        if (! $session) {
            throw new DomainException('AI session not found.', 404, 'ai_session_not_found');
        }

        return $session;
    }

    public function assertActive(AiSession $session): void
    {
        $idleMinutes = (int) config('shopmind.ai.limits.session_idle_minutes', 180);
        if ($session->status === 'active' && $session->last_activity_at && $session->last_activity_at->lt(now()->subMinutes($idleMinutes))) {
            $session->status = 'expired';
            $session->save();
        }

        if ($session->status !== 'active') {
            $code = $session->status === 'expired' ? 'ai_session_expired' : 'ai_session_inactive';
            throw new DomainException('AI session is not active.', 422, $code);
        }

        $max = (int) config('shopmind.ai.limits.max_messages_per_session', 40);
        if ($session->message_count >= $max) {
            throw new DomainException('AI session message limit reached.', 429, 'ai_session_limit');
        }

        if ($session->token_budget !== null && $session->tokens_used >= $session->token_budget) {
            throw new DomainException('AI session token budget exhausted.', 429, 'ai_token_budget');
        }
    }

    /**
     * @param  array<string, mixed>|null  $meta
     * @param  array<string, mixed>|null  $structured
     * @param  list<int>|null  $groundedProductIds
     */
    public function appendMessage(
        AiSession $session,
        string $role,
        string $content,
        ?array $meta = null,
        ?array $structured = null,
        ?int $promptTokens = null,
        ?int $completionTokens = null,
        bool $grounded = false,
        ?array $groundedProductIds = null,
        ?string $locale = null,
    ): AiMessage {
        $message = AiMessage::query()->create([
            'ai_session_id' => $session->id,
            'role' => $role,
            'locale' => $locale ?? $session->locale,
            'content' => $content,
            'meta' => $meta,
            'structured' => $structured,
            'prompt_tokens' => $promptTokens,
            'completion_tokens' => $completionTokens,
            'grounded' => $grounded,
            'grounded_product_ids' => $groundedProductIds,
            'sent_at' => now(),
        ]);

        $session->message_count = $session->message_count + 1;
        $session->tokens_used = $session->tokens_used + (int) $promptTokens + (int) $completionTokens;
        $session->last_activity_at = now();
        $session->save();

        return $message;
    }

    /**
     * Guest sessions stay unowned. Customer sessions belong to that customer only.
     * A staff login is not a customer, so it cannot own or read a customer session.
     */
    public function assertAccessible(AiSession $session, ?User $actor): void
    {
        $this->assertActive($session);
        $owner = Shopper::customer($actor);

        if ($session->user_id === null) {
            if ($owner !== null) {
                throw new DomainException('This AI session belongs to a guest.', 403, 'ai_session_forbidden');
            }

            return;
        }

        if ($owner === null || (int) $owner->id !== (int) $session->user_id) {
            throw new DomainException('You cannot access this AI session.', 403, 'ai_session_forbidden');
        }
    }

    /**
     * @return list<array{role: string, content: string}>
     */
    public function contextWindow(AiSession $session): array
    {
        $limit = (int) config('shopmind.ai.limits.max_context_messages', 12);

        return $session->messages()
            ->orderByDesc('id')
            ->limit($limit)
            ->get()
            ->reverse()
            ->map(fn (AiMessage $m) => [
                'role' => $m->role === 'assistant' ? 'assistant' : ($m->role === 'system' ? 'system' : 'user'),
                'content' => $m->content,
            ])
            ->values()
            ->all();
    }

    public function close(AiSession $session): AiSession
    {
        $session->status = 'closed';
        $session->save();

        return $session;
    }
}
