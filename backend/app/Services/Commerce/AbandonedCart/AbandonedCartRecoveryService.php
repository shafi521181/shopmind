<?php

namespace App\Services\Commerce\AbandonedCart;

use App\Enums\CartStatus;
use App\Http\Resources\Commerce\CartResource;
use App\Jobs\SendAbandonedCartRecoveryJob;
use App\Models\Cart;
use App\Models\CartRecoverySend;
use App\Models\CartRecoveryToken;
use App\Models\User;
use App\Services\Commerce\CartService;
use App\Services\Notifications\CustomerNotifier;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;

class AbandonedCartRecoveryService
{
    public function __construct(
        private readonly AbandonedCartEligibilityService $eligibility,
        private readonly CartRecoveryTokenService $tokens,
        private readonly AbandonedCartMailTransport $mail,
        private readonly CustomerNotifier $notifier,
        private readonly CartRecoverySanitizer $sanitizer,
        private readonly CartService $carts,
    ) {}

    /**
     * Queue recovery for a single cart (staff or scheduler). Idempotent per attempt number.
     *
     * @return array{cart: Cart, send: CartRecoverySend|null, queued: bool, reason: string|null}
     */
    public function queue(Cart $cart, bool $dispatchJob = true): array
    {
        $eval = $this->eligibility->evaluate($cart);
        if (! $eval['eligible']) {
            $this->markSuppressed($cart, (string) $eval['reason']);

            return [
                'cart' => $cart->fresh(),
                'send' => null,
                'queued' => false,
                'reason' => $eval['reason'],
            ];
        }

        $attempt = ((int) $cart->recovery_attempts) + 1;
        $idempotency = $this->idempotencyKey($cart->id, $attempt);

        $existing = CartRecoverySend::query()->where('idempotency_key', $idempotency)->first();
        if ($existing !== null) {
            if ($dispatchJob && in_array($existing->status, ['queued', 'failed'], true)) {
                SendAbandonedCartRecoveryJob::dispatch($cart->id, $attempt);
            }

            return [
                'cart' => $cart->fresh(),
                'send' => $existing,
                'queued' => $existing->status === 'queued',
                'reason' => 'idempotent_replay',
            ];
        }

        try {
            $send = DB::transaction(function () use ($cart, $attempt, $idempotency, $eval) {
                /** @var Cart $locked */
                $locked = Cart::query()->whereKey($cart->id)->lockForUpdate()->firstOrFail();
                $reEval = $this->eligibility->evaluate($locked);
                if (! $reEval['eligible']) {
                    $this->markSuppressed($locked, (string) $reEval['reason']);

                    return null;
                }

                $nextAttempt = ((int) $locked->recovery_attempts) + 1;
                $key = $this->idempotencyKey($locked->id, $nextAttempt);
                if (CartRecoverySend::query()->where('idempotency_key', $key)->exists()) {
                    return CartRecoverySend::query()->where('idempotency_key', $key)->first();
                }

                $mint = $this->tokens->mint($locked, $nextAttempt);

                $row = CartRecoverySend::query()->create([
                    'cart_id' => $locked->id,
                    'attempt_no' => $nextAttempt,
                    'idempotency_key' => $key,
                    'status' => 'queued',
                    'transport' => $this->mail->mode(),
                    'recipient_hash' => EmailConsentLookup::hash((string) $eval['email']),
                    'recipient_masked' => $this->maskEmail((string) $eval['email']),
                    'recovery_token_id' => $mint['model']->id,
                    'queued_at' => now(),
                ]);

                // Persist plain token only on the job payload via cache-less approach:
                // store encrypted plain on send? Prefer regenerating is wrong. Use notification payload later.
                // Temporarily stash plain on send via a non-persisted attribute for the job dispatch.
                $row->setAttribute('_plain_token', $mint['plain']);

                $locked->timestamps = false;
                $locked->recovery_status = 'queued';
                $locked->recovery_attempts = $nextAttempt;
                $locked->recovery_suppress_reason = null;
                $locked->save();

                return $row;
            });
        } catch (QueryException $e) {
            $send = CartRecoverySend::query()->where('idempotency_key', $idempotency)->first();
            if ($send === null) {
                throw $e;
            }
        }

        if ($send === null) {
            return [
                'cart' => $cart->fresh(),
                'send' => null,
                'queued' => false,
                'reason' => $cart->fresh()->recovery_suppress_reason ?? 'not_eligible',
            ];
        }

        if ($dispatchJob) {
            $plain = $send->getAttribute('_plain_token');
            SendAbandonedCartRecoveryJob::dispatch($cart->id, (int) $send->attempt_no, is_string($plain) ? $plain : null);
        }

        return [
            'cart' => $cart->fresh(),
            'send' => $send,
            'queued' => true,
            'reason' => null,
        ];
    }

    /**
     * @return array{scanned: int, queued: int, skipped: int}
     */
    public function queueDue(?int $limit = null): array
    {
        $limit ??= (int) config('shopmind.abandoned_cart.batch_limit', 50);
        $idleHours = (int) config('shopmind.abandoned_cart.idle_hours', 24);

        $carts = Cart::query()
            ->with(['items', 'user'])
            ->where('status', CartStatus::Open)
            ->where('updated_at', '<=', now()->subHours($idleHours))
            ->whereNotIn('recovery_status', ['suppressed', 'recovered'])
            ->where('recovery_attempts', '<', (int) config('shopmind.abandoned_cart.max_attempts', 2))
            ->orderBy('updated_at')
            ->limit($limit)
            ->get();

        $queued = 0;
        $skipped = 0;
        foreach ($carts as $cart) {
            $result = $this->queue($cart, true);
            if ($result['queued']) {
                $queued++;
            } else {
                $skipped++;
            }
        }

        return [
            'scanned' => $carts->count(),
            'queued' => $queued,
            'skipped' => $skipped,
        ];
    }

    public function deliver(int $cartId, int $attemptNo, ?string $plainToken = null): CartRecoverySend
    {
        $send = CartRecoverySend::query()
            ->where('cart_id', $cartId)
            ->where('attempt_no', $attemptNo)
            ->firstOrFail();

        if (in_array($send->status, ['sent', 'suppressed'], true)) {
            return $send;
        }

        $cart = Cart::query()->with(['items', 'user'])->findOrFail($cartId);
        $hard = $this->eligibility->evaluateIgnoringFrequency($cart);
        if (! $hard['eligible']) {
            return $this->suppressSend($send, $cart, (string) $hard['reason']);
        }

        $email = (string) $hard['email'];

        if ($plainToken === null) {
            $existing = $send->recovery_token_id
                ? CartRecoveryToken::query()->find($send->recovery_token_id)
                : null;
            if ($existing !== null && ! $existing->isActive()) {
                return $this->failSend($send, $cart, 'token_inactive');
            }
            // Plain token only lives on the job payload; remint if the worker lost it.
            $this->tokens->revokeForCart($cart);
            $mint = $this->tokens->mint($cart, $attemptNo);
            $plainToken = $mint['plain'];
            $send->recovery_token_id = $mint['model']->id;
            $send->save();
        }

        $url = $this->tokens->recoveryUrl($plainToken);
        $subject = 'You left items in your cart';
        $body = "Your cart is waiting.\n\nResume checkout: {$url}\n\nIf you did not request this, ignore this email.";

        try {
            $result = $this->mail->send($email, [
                'subject' => $subject,
                'body' => $body,
                'recovery_url' => $url,
                'cart_id' => $cart->id,
                'attempt' => $attemptNo,
            ]);
        } catch (\Throwable $e) {
            return $this->failSend($send, $cart, 'transport_error', $e->getMessage());
        }

        $log = $this->notifier->notify(
            'abandoned_cart_recovery',
            $hard['user'],
            $this->maskEmail($email),
            Cart::class,
            $cart->id,
            [
                'attempt' => $attemptNo,
                'transport' => $result['mode'],
                'message_id' => $result['message_id'],
                'recovery_url_omitted' => true,
            ],
            $result['mode'] === 'mock' ? 'log' : 'mail',
        );

        $send->forceFill([
            'status' => 'sent',
            'transport' => $result['mode'],
            'notification_log_id' => $log->id,
            'sent_at' => now(),
            'error_code' => null,
        ])->save();

        $cart->timestamps = false;
        $cart->forceFill([
            'recovery_status' => 'sent',
            'last_recovery_sent_at' => now(),
            'recovery_suppress_reason' => null,
        ])->save();

        return $send->fresh();
    }

    /**
     * Redeem a recovery token, sanitize lines, optionally merge into the shopper's current cart.
     * Never exposes another customer's identity. Attribution: recovery_clicked_at only.
     *
     * @return array{ok: true, cart_token: string, cart_id: int, source_cart_id: int, partial: bool, removed: list<array<string, mixed>>, adjusted: list<array<string, mixed>>, warnings: list<string>, cart: array<string, mixed>}|array{ok: false, code: string, message: string, status: int}
     */
    public function redeem(string $plainToken, ?User $actor = null, ?string $currentCartToken = null): array
    {
        $inspected = $this->tokens->inspect($plainToken);
        if ($inspected['status'] !== 'active') {
            $map = [
                'expired' => ['recovery_token_expired', 'This recovery link has expired.', 410],
                'used' => ['recovery_token_used', 'This recovery link was already used.', 410],
                'revoked' => ['recovery_token_revoked', 'This recovery link is no longer valid.', 410],
                'invalid' => ['recovery_token_invalid', 'Recovery link is invalid or expired.', 404],
            ];
            [$code, $message, $status] = $map[$inspected['status']] ?? $map['invalid'];

            return ['ok' => false, 'code' => $code, 'message' => $message, 'status' => $status];
        }

        /** @var CartRecoveryToken $token */
        $token = $inspected['token'];
        $recovered = Cart::query()->with(['items.variant.product'])->find($token->cart_id);

        if ($recovered === null) {
            $this->tokens->consume($token);

            return ['ok' => false, 'code' => 'recovery_token_invalid', 'message' => 'Recovery link is invalid or expired.', 'status' => 404];
        }

        if ($recovered->status === CartStatus::Converted) {
            $this->tokens->consume($token);

            return ['ok' => false, 'code' => 'recovery_cart_converted', 'message' => 'This cart was already checked out.', 'status' => 410];
        }

        if ($recovered->status !== CartStatus::Open || ($recovered->expires_at !== null && $recovered->expires_at->isPast())) {
            $this->tokens->consume($token);

            return ['ok' => false, 'code' => 'recovery_cart_unavailable', 'message' => 'This cart is no longer available.', 'status' => 410];
        }

        // Cross-account: a signed-in shopper cannot pull another user's cart into their session.
        // Token possession alone is enough for guests / the email recipient (no PII returned).
        if ($recovered->user_id !== null && $actor !== null && (int) $actor->id !== (int) $recovered->user_id) {
            return ['ok' => false, 'code' => 'recovery_cart_forbidden', 'message' => 'This recovery link belongs to another account.', 'status' => 403];
        }

        $sanitized = $this->sanitizer->sanitize($recovered);
        $recovered = $sanitized['cart'];

        if ($recovered->items->isEmpty()) {
            $this->tokens->consume($token);
            $this->suppressOnExpireOrEmpty($recovered, 'empty');

            return [
                'ok' => false,
                'code' => 'recovery_cart_empty',
                'message' => 'Nothing from this cart is available to restore.',
                'status' => 422,
            ];
        }

        $this->tokens->consume($token);
        if ($recovered->recovery_clicked_at === null) {
            $recovered->timestamps = false;
            $recovered->forceFill(['recovery_clicked_at' => now()])->save();
        }

        $active = $recovered;
        if ($actor !== null) {
            $userCart = $this->carts->resolve($currentCartToken, $actor);
            if ((int) $userCart->id !== (int) $recovered->id) {
                $active = $this->carts->merge($recovered, $userCart);
            }
        } elseif ($currentCartToken && $currentCartToken !== (string) $recovered->cart_token) {
            $current = Cart::query()
                ->where('cart_token', $currentCartToken)
                ->where('status', CartStatus::Open)
                ->first();
            if ($current && (int) $current->id !== (int) $recovered->id && $current->items()->exists()) {
                // Merge recovered lines into the shopper's current guest bag (no silent replace).
                $active = $this->carts->merge($recovered, $current);
            }
        }

        $active = $active->fresh(['items.variant.product.media']);
        $partial = $sanitized['removed'] !== [] || $sanitized['adjusted'] !== [];

        return [
            'ok' => true,
            'cart_token' => (string) $active->cart_token,
            'cart_id' => (int) $active->id,
            'source_cart_id' => (int) $recovered->id,
            'partial' => $partial,
            'removed' => $sanitized['removed'],
            'adjusted' => $sanitized['adjusted'],
            'warnings' => $sanitized['warnings'],
            'cart' => (new CartResource($active))->resolve(),
        ];
    }

    public function suppressOnConversion(Cart $cart): void
    {
        $clicked = $cart->recovery_clicked_at !== null;
        $wasSent = in_array($cart->recovery_status, ['queued', 'sent', 'failed'], true)
            || ((int) $cart->recovery_attempts) > 0;

        $cart->timestamps = false;
        $cart->forceFill([
            'recovery_status' => ($clicked && $wasSent) ? 'recovered' : 'suppressed',
            'recovery_suppress_reason' => 'converted',
            'recovered_at' => ($clicked && $wasSent) ? now() : $cart->recovered_at,
        ])->save();

        $this->tokens->revokeForCart($cart);
    }

    public function suppressOnExpireOrEmpty(Cart $cart, string $reason): void
    {
        $this->markSuppressed($cart, $reason);
        $this->tokens->revokeForCart($cart);
    }

    private function markSuppressed(Cart $cart, string $reason): void
    {
        if (in_array($cart->recovery_status, ['recovered'], true)) {
            return;
        }

        // Soft skip reasons should not permanently suppress scheduling.
        if (in_array($reason, ['not_idle', 'frequency_cap', 'feature_disabled', 'max_attempts', 'consent_required', 'no_eligible_email'], true)) {
            return;
        }

        $cart->timestamps = false;
        $cart->forceFill([
            'recovery_status' => 'suppressed',
            'recovery_suppress_reason' => $reason,
        ])->save();
    }

    private function suppressSend(CartRecoverySend $send, Cart $cart, string $reason): CartRecoverySend
    {
        $send->forceFill([
            'status' => 'suppressed',
            'suppress_reason' => $reason,
            'failed_at' => now(),
            'error_code' => $reason,
        ])->save();

        $this->markSuppressed($cart, $reason);
        $this->tokens->revokeForCart($cart);

        $this->notifier->notify(
            'abandoned_cart_recovery_suppressed',
            $cart->user,
            $send->recipient_masked,
            Cart::class,
            $cart->id,
            ['attempt' => $send->attempt_no, 'reason' => $reason],
            'log',
        );

        return $send->fresh();
    }

    private function failSend(CartRecoverySend $send, Cart $cart, string $code, ?string $detail = null): CartRecoverySend
    {
        $send->forceFill([
            'status' => 'failed',
            'error_code' => $code,
            'failed_at' => now(),
            'suppress_reason' => $detail !== null ? substr($detail, 0, 64) : null,
        ])->save();

        $cart->timestamps = false;
        $cart->forceFill([
            'recovery_status' => 'failed',
        ])->save();

        return $send->fresh();
    }

    private function idempotencyKey(int $cartId, int $attempt): string
    {
        return 'acr:'.$cartId.':'.$attempt;
    }

    private function maskEmail(string $email): string
    {
        $email = trim($email);
        $at = strpos($email, '@');
        if ($at === false) {
            return '***';
        }
        $local = substr($email, 0, $at);
        $domain = substr($email, $at + 1);
        $keep = max(1, min(2, strlen($local)));

        return substr($local, 0, $keep).'***@'.$domain;
    }
}
