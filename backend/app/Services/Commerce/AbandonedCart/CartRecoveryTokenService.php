<?php

namespace App\Services\Commerce\AbandonedCart;

use App\Models\Cart;
use App\Models\CartRecoveryToken;
use Illuminate\Support\Str;

class CartRecoveryTokenService
{
    /**
     * @return array{plain: string, model: CartRecoveryToken}
     */
    public function mint(Cart $cart, int $attemptNo): array
    {
        $plain = Str::random(48);
        $model = CartRecoveryToken::query()->create([
            'cart_id' => $cart->id,
            'token_hash' => hash('sha256', $plain),
            'attempt_no' => $attemptNo,
            'expires_at' => now()->addHours((int) config('shopmind.abandoned_cart.token_ttl_hours', 72)),
        ]);

        return ['plain' => $plain, 'model' => $model];
    }

    public function findActive(string $plain): ?CartRecoveryToken
    {
        $inspected = $this->inspect($plain);

        return $inspected['status'] === 'active' ? $inspected['token'] : null;
    }

    /**
     * @return array{status: string, token: CartRecoveryToken|null}
     */
    public function inspect(string $plain): array
    {
        if ($plain === '' || strlen($plain) < 32) {
            return ['status' => 'invalid', 'token' => null];
        }

        $token = CartRecoveryToken::query()
            ->where('token_hash', hash('sha256', $plain))
            ->first();

        if ($token === null) {
            return ['status' => 'invalid', 'token' => null];
        }
        if ($token->revoked_at !== null) {
            return ['status' => 'revoked', 'token' => $token];
        }
        if ($token->used_at !== null) {
            return ['status' => 'used', 'token' => $token];
        }
        if ($token->expires_at === null || $token->expires_at->isPast()) {
            return ['status' => 'expired', 'token' => $token];
        }

        return ['status' => 'active', 'token' => $token];
    }

    public function consume(CartRecoveryToken $token): void
    {
        if ($token->used_at === null) {
            $token->forceFill(['used_at' => now()])->save();
        }
    }

    public function revokeForCart(Cart $cart): int
    {
        return CartRecoveryToken::query()
            ->where('cart_id', $cart->id)
            ->whereNull('revoked_at')
            ->whereNull('used_at')
            ->update(['revoked_at' => now()]);
    }

    public function recoveryUrl(string $plainToken): string
    {
        $base = rtrim((string) config('app.frontend_url', config('shopmind.frontend_url', env('FRONTEND_URL', 'http://127.0.0.1:3000'))), '/');
        $path = (string) config('shopmind.abandoned_cart.storefront_path', '/cart/recover');

        return $base.$path.'?token='.urlencode($plainToken);
    }
}
