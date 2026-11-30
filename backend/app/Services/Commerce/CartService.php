<?php

namespace App\Services\Commerce;

use App\Enums\CartStatus;
use App\Enums\VariantStatus;
use App\Exceptions\DomainException;
use App\Models\Cart;
use App\Models\CartItem;
use App\Models\ProductVariant;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\B2b\CorporatePricingService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CartService
{
    public function __construct(
        private readonly CartPricingService $pricing,
        private readonly CouponValidationService $coupons,
        private readonly CorporatePricingService $corporatePricing,
    ) {}

    public function create(?User $user = null, ?string $cartToken = null): Cart
    {
        $warehouse = Warehouse::query()->active()->where('is_default', true)->first()
            ?? Warehouse::query()->active()->first();

        return Cart::query()->create([
            'cart_token' => $cartToken ?? (string) Str::uuid(),
            'user_id' => $user?->id,
            'warehouse_id' => $warehouse?->id,
            'status' => CartStatus::Open,
            'currency_code' => config('shopmind.commerce.default_currency', 'BDT'),
            'expires_at' => now()->addHours((int) config('shopmind.commerce.cart_ttl_hours', 72)),
        ]);
    }

    public function resolve(?string $cartToken, ?User $user = null): Cart
    {
        if ($user) {
            $userCart = Cart::query()
                ->where('user_id', $user->id)
                ->where('status', CartStatus::Open)
                ->where(function ($q) {
                    $q->whereNull('expires_at')->orWhere('expires_at', '>', now());
                })
                ->latest('id')
                ->first();

            if ($cartToken) {
                $guest = Cart::query()
                    ->where('cart_token', $cartToken)
                    ->where('status', CartStatus::Open)
                    ->first();

                if ($guest && (int) $guest->user_id !== (int) $user->id) {
                    return $this->merge($guest, $userCart ?? $this->create($user));
                }
            }

            return $userCart ?? $this->create($user);
        }

        if ($cartToken) {
            $cart = Cart::query()->where('cart_token', $cartToken)->where('status', CartStatus::Open)->first();
            if ($cart && $cart->isOpen()) {
                return $cart;
            }
        }

        return $this->create();
    }

    public function merge(Cart $guestCart, Cart $userCart): Cart
    {
        if ($guestCart->id === $userCart->id) {
            return $userCart->load('items.variant');
        }

        return DB::transaction(function () use ($guestCart, $userCart) {
            $guestCart->load('items');
            foreach ($guestCart->items as $item) {
                $existing = $userCart->items()->where('product_variant_id', $item->product_variant_id)->first();
                if ($existing) {
                    $existing->quantity += $item->quantity;
                    $existing->unit_price_amount_minor = $item->unit_price_amount_minor;
                    $existing->save();
                } else {
                    $userCart->items()->create([
                        'product_variant_id' => $item->product_variant_id,
                        'quantity' => $item->quantity,
                        'unit_price_amount_minor' => $item->unit_price_amount_minor,
                        'currency_code' => $item->currency_code,
                    ]);
                }
            }

            if ($guestCart->coupon_code && ! $userCart->coupon_code) {
                $userCart->coupon_code = $guestCart->coupon_code;
            }

            $guestCart->status = CartStatus::Abandoned;
            $guestCart->save();
            $userCart->save();

            return $userCart->fresh(['items.variant']);
        });
    }

    public function addItem(Cart $cart, int $variantId, int $quantity): Cart
    {
        $this->assertOpen($cart);
        if ($quantity < 1) {
            throw new DomainException('Quantity must be at least 1.', 422, 'invalid_quantity');
        }

        $variant = ProductVariant::query()->with('product')->findOrFail($variantId);
        if ($variant->status !== VariantStatus::Active) {
            throw new DomainException('Variant is not available for purchase.', 422, 'variant_unavailable');
        }
        $product = $variant->product;
        if ($product === null || ! $product->isPubliclyVisible()) {
            throw new DomainException('This product is not available for purchase.', 422, 'product_unavailable');
        }

        return DB::transaction(function () use ($cart, $variant, $quantity) {
            $user = $cart->user_id ? User::query()->find($cart->user_id) : null;
            $item = $cart->items()->where('product_variant_id', $variant->id)->first();
            $nextQty = $item ? ((int) $item->quantity + $quantity) : $quantity;
            $unit = (int) $this->corporatePricing->resolveForUser($user, $variant, $nextQty)['unit_price_amount_minor'];

            if ($item) {
                $item->quantity = $nextQty;
                $item->unit_price_amount_minor = $unit;
                $item->save();
            } else {
                CartItem::query()->create([
                    'cart_id' => $cart->id,
                    'product_variant_id' => $variant->id,
                    'quantity' => $quantity,
                    'unit_price_amount_minor' => $unit,
                    'currency_code' => $variant->currency_code,
                ]);
            }

            $cart->expires_at = now()->addHours((int) config('shopmind.commerce.cart_ttl_hours', 72));
            $cart->save();

            return $cart->fresh(['items.variant']);
        });
    }

    public function updateItem(Cart $cart, CartItem $item, int $quantity): Cart
    {
        $this->assertOpen($cart);
        abort_unless((int) $item->cart_id === (int) $cart->id, 404);

        if ($quantity < 1) {
            $item->delete();
        } else {
            $variant = $item->variant;
            $item->quantity = $quantity;
            if ($variant) {
                $user = $cart->user_id ? User::query()->find($cart->user_id) : null;
                $item->unit_price_amount_minor = (int) $this->corporatePricing
                    ->resolveForUser($user, $variant, $quantity)['unit_price_amount_minor'];
            }
            $item->save();
        }

        $fresh = $cart->fresh(['items.variant']);
        $this->suppressRecoveryIfEmpty($fresh);

        return $fresh;
    }

    public function removeItem(Cart $cart, CartItem $item): Cart
    {
        $this->assertOpen($cart);
        abort_unless((int) $item->cart_id === (int) $cart->id, 404);
        $item->delete();

        $fresh = $cart->fresh(['items.variant']);
        $this->suppressRecoveryIfEmpty($fresh);

        return $fresh;
    }

    private function suppressRecoveryIfEmpty(?Cart $cart): void
    {
        if ($cart === null || $cart->items->isNotEmpty()) {
            return;
        }
        app(\App\Services\Commerce\AbandonedCart\AbandonedCartRecoveryService::class)
            ->suppressOnExpireOrEmpty($cart, 'empty');
    }

    public function applyCoupon(Cart $cart, string $code): Cart
    {
        $this->assertOpen($cart);
        $pricing = $this->pricing->recalculate($cart);
        $this->coupons->validateAndQuote($code, $pricing['subtotal_amount_minor']);
        $cart->coupon_code = strtoupper(trim($code));
        $cart->save();

        return $cart->fresh(['items.variant']);
    }

    public function clearCoupon(Cart $cart): Cart
    {
        $this->assertOpen($cart);
        $cart->coupon_code = null;
        $cart->save();

        return $cart->fresh(['items.variant']);
    }

    public function expireDue(): int
    {
        $due = Cart::query()
            ->where('status', CartStatus::Open)
            ->whereNotNull('expires_at')
            ->where('expires_at', '<=', now())
            ->get();

        $count = 0;
        $recovery = app(\App\Services\Commerce\AbandonedCart\AbandonedCartRecoveryService::class);
        foreach ($due as $cart) {
            $cart->status = CartStatus::Abandoned;
            $cart->save();
            $recovery->suppressOnExpireOrEmpty($cart, 'expired');
            $count++;
        }

        return $count;
    }

    private function assertOpen(Cart $cart): void
    {
        if (! $cart->isOpen()) {
            throw new DomainException('Cart is not open.', 422, 'cart_closed');
        }
    }
}
