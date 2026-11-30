<?php

namespace App\Services\Commerce\AbandonedCart;

use App\Enums\CartStatus;
use App\Models\Cart;
use App\Models\CheckoutSession;
use App\Models\User;

class AbandonedCartEligibilityService
{
    public function __construct(
        private readonly EmailConsentLookup $consent,
    ) {}

    /**
     * @return array{eligible: bool, reason: string|null, email: string|null, user: User|null}
     */
    public function evaluate(Cart $cart, ?int $idleHours = null): array
    {
        $idleHours ??= (int) config('shopmind.abandoned_cart.idle_hours', 24);
        $maxAttempts = (int) config('shopmind.abandoned_cart.max_attempts', 2);
        $minGapHours = (int) config('shopmind.abandoned_cart.min_hours_between_attempts', 48);

        if (! (bool) config('shopmind.abandoned_cart.enabled', true)) {
            return $this->deny('feature_disabled');
        }

        if ($cart->status !== CartStatus::Open) {
            return $this->deny($cart->status === CartStatus::Converted ? 'converted' : 'not_open');
        }

        if ($cart->expires_at !== null && $cart->expires_at->isPast()) {
            return $this->deny('expired');
        }

        if (in_array($cart->recovery_status, ['suppressed', 'recovered'], true)) {
            return $this->deny($cart->recovery_status === 'recovered' ? 'already_recovered' : 'suppressed');
        }

        $cart->loadMissing('items', 'user');
        if ($cart->items->isEmpty()) {
            return $this->deny('empty');
        }

        if ($cart->updated_at === null || $cart->updated_at->gt(now()->subHours($idleHours))) {
            return $this->deny('not_idle');
        }

        $attempts = (int) $cart->recovery_attempts;
        if ($attempts >= $maxAttempts) {
            return $this->deny('max_attempts');
        }

        if ($cart->last_recovery_sent_at !== null
            && $cart->last_recovery_sent_at->gt(now()->subHours($minGapHours))) {
            return $this->deny('frequency_cap');
        }

        [$email, $user] = $this->resolveContact($cart);
        if ($email === null || ! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return $this->deny('no_eligible_email');
        }

        // Guest carts require authorized consent for the contact email.
        if ($cart->user_id === null && ! $this->consent->hasMarketingEmailConsent(null, $email)) {
            return $this->deny('consent_required');
        }

        if ($cart->user_id !== null && ! $this->consent->hasMarketingEmailConsent($user, $email)) {
            return $this->deny('consent_required');
        }

        return [
            'eligible' => true,
            'reason' => null,
            'email' => $email,
            'user' => $user,
        ];
    }

    /**
     * Hard stops only (used at deliver time after an attempt was already queued).
     *
     * @return array{eligible: bool, reason: string|null, email: string|null, user: User|null}
     */
    public function evaluateIgnoringFrequency(Cart $cart): array
    {
        if (! (bool) config('shopmind.abandoned_cart.enabled', true)) {
            return $this->deny('feature_disabled');
        }

        if ($cart->status !== CartStatus::Open) {
            return $this->deny($cart->status === CartStatus::Converted ? 'converted' : 'not_open');
        }

        if ($cart->expires_at !== null && $cart->expires_at->isPast()) {
            return $this->deny('expired');
        }

        if (in_array($cart->recovery_status, ['suppressed', 'recovered'], true)) {
            return $this->deny($cart->recovery_status === 'recovered' ? 'already_recovered' : 'suppressed');
        }

        $cart->loadMissing('items', 'user');
        if ($cart->items->isEmpty()) {
            return $this->deny('empty');
        }

        [$email, $user] = $this->resolveContact($cart);
        if ($email === null || ! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return $this->deny('no_eligible_email');
        }

        if (! $this->consent->hasMarketingEmailConsent($cart->user_id ? $user : null, $email)) {
            return $this->deny('consent_required');
        }

        return [
            'eligible' => true,
            'reason' => null,
            'email' => $email,
            'user' => $user,
        ];
    }

    /**
     * @return array{0: string|null, 1: User|null}
     */
    public function resolveContact(Cart $cart): array
    {
        $cart->loadMissing('user');
        $user = $cart->user;

        if ($user?->email) {
            return [(string) $user->email, $user];
        }

        $sessionEmail = CheckoutSession::query()
            ->where('cart_id', $cart->id)
            ->whereNotNull('email')
            ->orderByDesc('id')
            ->value('email');

        if (is_string($sessionEmail) && trim($sessionEmail) !== '') {
            return [trim($sessionEmail), null];
        }

        return [null, null];
    }

    /**
     * @return array{eligible: bool, reason: string|null, email: string|null, user: User|null}
     */
    private function deny(string $reason): array
    {
        return [
            'eligible' => false,
            'reason' => $reason,
            'email' => null,
            'user' => null,
        ];
    }
}
