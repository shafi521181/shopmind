<?php

namespace App\Services\Commerce;

use App\Enums\CartStatus;
use App\Enums\CheckoutStatus;
use App\Enums\FulfillmentStatus;
use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\ShippingStatus;
use App\Exceptions\DomainException;
use App\Models\Address;
use App\Models\Cart;
use App\Models\CheckoutSession;
use App\Models\CouponRedemption;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PaymentAttempt;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\Inventory\ReservationService;
use App\Services\Loyalty\OrderLoyaltyService;
use App\Services\Payments\CodService;
use App\Services\Promotions\PromotionEngine;
use App\Services\Promotions\PromotionReversalService;
use App\Services\Tracking\PurchaseTrackingService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class CheckoutService
{
    public function __construct(
        private readonly CartPricingService $pricing,
        private readonly ShippingQuoteService $shipping,
        private readonly ReservationService $reservations,
        private readonly OrderTimelineService $timeline,
        private readonly CodService $cod,
        private readonly PromotionEngine $promotions,
        private readonly PromotionReversalService $promotionReversals,
        private readonly OrderLoyaltyService $orderLoyalty,
        private readonly PurchaseTrackingService $purchaseTracking,
    ) {}

    /**
     * @param  array{
     *     email?: string|null,
     *     phone?: string|null,
     *     shipping_address_id?: int|null,
     *     shipping_address?: array<string, mixed>|null,
     *     billing_address?: array<string, mixed>|null,
     *     shipping_method_code: string,
     *     payment_method_code: string,
     *     analytics_consent?: bool,
     *     advertising_consent?: bool,
     *     loyalty_points_to_redeem?: int|null,
     *     idempotency_key?: string|null
     * }  $data
     */
    public function start(Cart $cart, array $data, ?User $user = null): CheckoutSession
    {
        if (! $cart->isOpen() || $cart->items()->count() < 1) {
            throw new DomainException('Cart is empty or closed.', 422, 'cart_empty');
        }

        if (! empty($data['idempotency_key'])) {
            $existing = CheckoutSession::query()->where('idempotency_key', $data['idempotency_key'])->first();
            if ($existing) {
                return $existing->load('cart.items');
            }
        }

        $address = $this->resolveAddressSnapshot($data, $user);
        $this->assertContact($data, $user, $address);

        $methods = config('shopmind.commerce.payment_methods', []);
        if (! isset($methods[$data['payment_method_code']])) {
            throw new DomainException('Unsupported payment method.', 422, 'invalid_payment_method');
        }

        $shippingQuote = $this->shipping->quote($data['shipping_method_code'], $address);
        $totals = $this->pricing->recalculate($cart, [
            'shipping_method_code' => $data['shipping_method_code'],
            'address' => $address,
        ]);

        $estimatedTotal = max(
            0,
            $totals['subtotal_amount_minor'] - $totals['discount_amount_minor'] + $shippingQuote['amount_minor'] + $totals['tax_amount_minor']
        );

        if ($data['payment_method_code'] === 'cod') {
            $this->cod->assertEligible(null, $address, $estimatedTotal);
        }

        $warehouseId = $cart->warehouse_id
            ?? Warehouse::query()->active()->where('is_default', true)->value('id')
            ?? Warehouse::query()->active()->value('id');

        if (! $warehouseId) {
            throw new DomainException('No active warehouse configured.', 422, 'warehouse_missing');
        }

        $this->pricing->assertInventoryAvailable($cart, (int) $warehouseId);

        $requestedLoyalty = max(0, (int) ($data['loyalty_points_to_redeem'] ?? 0));
        $loyaltyPreview = ['available' => 0, 'max_redeemable' => 0, 'min_redeem' => 0, 'enabled' => false];
        if ($user && $requestedLoyalty > 0) {
            $loyaltyPreview = $this->orderLoyalty->quoteRedemption(
                $user,
                max(0, $totals['subtotal_amount_minor'] - $totals['discount_amount_minor']),
            );
        }

        return CheckoutSession::query()->create([
            'checkout_token' => (string) Str::uuid(),
            'idempotency_key' => $data['idempotency_key'] ?? ('chk-'.Str::uuid()),
            'cart_id' => $cart->id,
            'user_id' => $user?->id ?? $cart->user_id,
            'status' => CheckoutStatus::Pending,
            'email' => $data['email'] ?? $user?->email ?? $address['email'] ?? null,
            'phone' => $data['phone'] ?? $address['phone'] ?? null,
            'shipping_address_id' => $data['shipping_address_id'] ?? null,
            'shipping_address_snapshot' => $address,
            'billing_address_snapshot' => $data['billing_address'] ?? $address,
            'shipping_method_code' => $data['shipping_method_code'],
            'payment_method_code' => $data['payment_method_code'],
            'coupon_code' => $cart->coupon_code,
            'currency_code' => $totals['currency_code'],
            'subtotal_amount_minor' => $totals['subtotal_amount_minor'],
            'shipping_amount_minor' => $shippingQuote['amount_minor'],
            'discount_amount_minor' => $totals['discount_amount_minor'],
            'tax_amount_minor' => $totals['tax_amount_minor'],
            'total_amount_minor' => max(0, $totals['subtotal_amount_minor'] - $totals['discount_amount_minor'] + $shippingQuote['amount_minor'] + $totals['tax_amount_minor']),
            'snapshot' => [
                'lines' => $totals['lines'],
                'warnings' => $totals['warnings'],
                'warehouse_id' => $warehouseId,
                'shipping_quote' => $shippingQuote,
                'loyalty_points_to_redeem' => $requestedLoyalty,
                'loyalty_quote' => $loyaltyPreview,
                'tracking_consent' => [
                    'analytics' => (bool) ($data['analytics_consent'] ?? false),
                    'advertising' => (bool) ($data['advertising_consent'] ?? false),
                ],
            ],
            'expires_at' => now()->addMinutes((int) config('shopmind.commerce.checkout_ttl_minutes', 30)),
        ]);
    }

    /**
     * Idempotent order submission — retries return the same order.
     */
    public function submit(CheckoutSession $checkout, ?User $actor = null): Order
    {
        if ($checkout->order_id) {
            return Order::query()->with(['items', 'statusHistories', 'paymentAttempts'])->findOrFail($checkout->order_id);
        }

        if (! $checkout->isSubmittable()) {
            throw new DomainException('Checkout session cannot be submitted.', 422, 'checkout_not_submittable');
        }

        return DB::transaction(function () use ($checkout, $actor) {
            /** @var CheckoutSession $locked */
            $locked = CheckoutSession::query()->whereKey($checkout->id)->lockForUpdate()->firstOrFail();

            if ($locked->order_id) {
                return Order::query()->with(['items', 'statusHistories', 'paymentAttempts'])->findOrFail($locked->order_id);
            }

            if (! $locked->isSubmittable()) {
                throw new DomainException('Checkout session cannot be submitted.', 422, 'checkout_not_submittable');
            }

            $cart = Cart::query()->whereKey($locked->cart_id)->lockForUpdate()->firstOrFail();
            if (! $cart->isOpen()) {
                throw new DomainException('Cart is no longer open.', 422, 'cart_closed');
            }

            $address = $locked->shipping_address_snapshot ?? [];
            $totals = $this->pricing->recalculate($cart, [
                'shipping_method_code' => $locked->shipping_method_code,
                'address' => $address,
            ]);

            // Never trust stored checkout totals blindly — recompute (includes server-side promos).
            $subtotal = $totals['subtotal_amount_minor'];
            $discount = $totals['discount_amount_minor'];
            $shippingAmount = $totals['shipping_amount_minor'];
            $tax = $totals['tax_amount_minor'];
            $promoQuote = $this->promotions->quote($subtotal, [
                'coupon_code' => $locked->coupon_code,
                'user_id' => $locked->user_id,
                'shipping_amount_minor' => $this->shipping->quote((string) $locked->shipping_method_code, $address)['amount_minor'],
            ]);

            $requestedLoyalty = max(0, (int) (($locked->snapshot['loyalty_points_to_redeem'] ?? 0)));
            $loyaltyDiscount = 0;
            $loyaltyPoints = 0;
            if ($requestedLoyalty > 0 && $locked->user_id) {
                $owner = User::query()->find($locked->user_id);
                if ($owner) {
                    $quote = $this->orderLoyalty->quoteRedemption(
                        $owner,
                        max(0, $subtotal - $discount),
                    );
                    $loyaltyPoints = min($requestedLoyalty, (int) $quote['max_redeemable']);
                    if ($loyaltyPoints > 0 && $loyaltyPoints < (int) $quote['min_redeem']) {
                        throw new DomainException(
                            'Loyalty redemption below minimum.',
                            422,
                            'loyalty_min_redeem',
                        );
                    }
                    $loyaltyDiscount = $loyaltyPoints; // 1 point = 1 minor
                    $discount += $loyaltyDiscount;
                }
            }

            $total = max(0, $subtotal - $discount + $shippingAmount + $tax);

            $warehouseId = (int) ($locked->snapshot['warehouse_id'] ?? $cart->warehouse_id);
            $cart->load('items.variant');
            $this->pricing->assertInventoryAvailable($cart, $warehouseId);

            $pricingContext = $totals['pricing_context'] ?? ['company_id' => null, 'channel' => 'storefront'];
            $linePrices = collect($totals['lines'] ?? [])->keyBy('product_variant_id');

            $order = Order::query()->create([
                'order_number' => 'ORD-'.now()->format('Ymd').'-'.strtoupper(Str::random(8)),
                'idempotency_key' => $locked->idempotency_key,
                'user_id' => $locked->user_id,
                'company_id' => $pricingContext['company_id'] ?? null,
                'channel' => $pricingContext['channel'] ?? 'storefront',
                'checkout_session_id' => $locked->id,
                'warehouse_id' => $warehouseId,
                'guest_email' => $locked->user_id ? null : $locked->email,
                'status' => OrderStatus::Placed,
                'payment_status' => PaymentStatus::Pending,
                'fulfillment_status' => FulfillmentStatus::Unfulfilled,
                'shipping_status' => ShippingStatus::Pending,
                'currency_code' => $locked->currency_code,
                'subtotal_amount_minor' => $subtotal,
                'shipping_amount_minor' => $shippingAmount,
                'discount_amount_minor' => $discount,
                'tax_amount_minor' => $tax,
                'total_amount_minor' => $total,
                'shipping_address_snapshot' => $address,
                'billing_address_snapshot' => $locked->billing_address_snapshot,
                'shipping_method_code' => $locked->shipping_method_code,
                'payment_method_code' => $locked->payment_method_code,
                'coupon_code' => $locked->coupon_code,
                'placed_at' => now(),
            ]);

            if ($loyaltyPoints > 0 && $locked->user_id) {
                $owner = User::query()->findOrFail($locked->user_id);
                $this->orderLoyalty->burnForOrder($owner, $order, $loyaltyPoints);
                $snap = $locked->snapshot ?? [];
                $snap['loyalty_points_redeemed'] = $loyaltyPoints;
                $snap['loyalty_discount_minor'] = $loyaltyDiscount;
                $locked->snapshot = $snap;
            }

            $reservationTtl = now()->addMinutes((int) config('shopmind.commerce.reservation_ttl_minutes', 30));

            foreach ($cart->items as $cartItem) {
                $variant = $cartItem->variant;
                $reservation = $this->reservations->reserve([
                    'warehouse_id' => $warehouseId,
                    'product_variant_id' => $cartItem->product_variant_id,
                    'quantity' => (int) $cartItem->quantity,
                    'owner_type' => 'order',
                    'owner_id' => $order->id,
                    'idempotency_key' => 'order-'.$order->id.'-variant-'.$cartItem->product_variant_id,
                    'expires_at' => $reservationTtl,
                ], $actor);

                $unit = (int) ($linePrices->get($cartItem->product_variant_id)['unit_price_amount_minor']
                    ?? $cartItem->unit_price_amount_minor
                    ?? $variant->price_amount_minor);
                $qty = (int) $cartItem->quantity;

                OrderItem::query()->create([
                    'order_id' => $order->id,
                    'product_variant_id' => $cartItem->product_variant_id,
                    'inventory_reservation_id' => $reservation->id,
                    'sku' => $variant->sku,
                    'name_snapshot' => $variant->name,
                    'quantity' => $qty,
                    'unit_price_amount_minor' => $unit,
                    'line_total_amount_minor' => $unit * $qty,
                    'currency_code' => $variant->currency_code,
                ]);
            }

            if ($locked->coupon_code) {
                $coupon = \App\Models\Coupon::query()->where('code', $locked->coupon_code)->first();
                if ($coupon) {
                    CouponRedemption::query()->create([
                        'coupon_id' => $coupon->id,
                        'order_id' => $order->id,
                        'user_id' => $locked->user_id,
                        'discount_amount_minor' => $promoQuote['coupon_discount_amount_minor'] ?: $discount,
                        'currency_code' => $order->currency_code,
                        'redeemed_at' => now(),
                    ]);
                    $coupon->increment('redemption_count');
                }
            }

            $this->promotionReversals->recordApplication($order, $promoQuote);

            // Payment attempt initiated only — NEVER mark succeeded from frontend redirect.
            PaymentAttempt::query()->create([
                'attempt_ref' => 'PAY-'.strtoupper(Str::random(12)),
                'idempotency_key' => 'pay-init-'.$locked->idempotency_key,
                'order_id' => $order->id,
                'provider' => $locked->payment_method_code === 'cod' ? 'cod' : (string) config('shopmind.payments.default_provider', 'sandbox'),
                'method_code' => $locked->payment_method_code,
                'status' => 'initiated',
                'currency_code' => $order->currency_code,
                'amount_minor' => $total,
                'is_sandbox' => $locked->payment_method_code !== 'cod',
                'provider_payload' => [
                    'note' => $locked->payment_method_code === 'cod'
                        ? 'COD — collection tracked separately from delivery.'
                        : 'Initiated at order placement. Success requires provider webhook/admin confirmation.',
                ],
                'attempted_at' => now(),
            ]);

            if ($locked->payment_method_code === 'cod') {
                $this->cod->ensureCollection($order->fresh());
            }

            $cart->status = CartStatus::Converted;
            $cart->save();
            // ABANDON-1 — stop further recovery; attribute recovered only if link was used.
            app(\App\Services\Commerce\AbandonedCart\AbandonedCartRecoveryService::class)
                ->suppressOnConversion($cart);

            $locked->status = CheckoutStatus::Completed;
            $locked->order_id = $order->id;
            $locked->subtotal_amount_minor = $subtotal;
            $locked->shipping_amount_minor = $shippingAmount;
            $locked->discount_amount_minor = $discount;
            $locked->tax_amount_minor = $tax;
            $locked->total_amount_minor = $total;
            $locked->save();

            $this->timeline->record($order, 'status', null, OrderStatus::Placed->value, $actor, 'Order placed');
            $this->timeline->record($order, 'payment_status', null, PaymentStatus::Pending->value, $actor, 'Payment pending — not confirmed by frontend');
            $this->timeline->record($order, 'fulfillment_status', null, FulfillmentStatus::Unfulfilled->value, $actor);

            $issuedGuestToken = null;
            if ($order->user_id === null) {
                $issuedGuestToken = Str::random(48);
                $order->forceFill([
                    'guest_access_token_hash' => hash('sha256', $issuedGuestToken),
                    'guest_access_token_expires_at' => now()->addDays((int) config('shopmind.commerce.guest_tracking.token_ttl_days', 90)),
                ])->save();
            }

            $fresh = $order->fresh(['items', 'statusHistories', 'paymentAttempts', 'user']);
            $fresh->issuedGuestAccessToken = $issuedGuestToken;

            if ($locked->payment_method_code === 'cod') {
                $this->purchaseTracking->emitIfEligible($fresh, 'cod_confirmed');
            }

            return $fresh;
        });
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function resolveAddressSnapshot(array $data, ?User $user): array
    {
        if (! empty($data['shipping_address_id'])) {
            $address = Address::query()->findOrFail($data['shipping_address_id']);
            if ($user && (int) $address->user_id !== (int) $user->id) {
                throw new DomainException('Address does not belong to user.', 403, 'forbidden_address');
            }

            return $address->toSnapshot();
        }

        $address = $data['shipping_address'] ?? null;
        if (! is_array($address)) {
            throw new DomainException('Shipping address is required.', 422, 'address_required');
        }

        foreach (['name', 'phone', 'line1', 'district', 'division'] as $field) {
            if (empty($address[$field])) {
                throw new DomainException("Shipping address field {$field} is required.", 422, 'address_invalid');
            }
        }

        $address['country_code'] = $address['country_code'] ?? 'BD';

        return $address;
    }

    /**
     * @param  array<string, mixed>  $data
     * @param  array<string, mixed>  $address
     */
    private function assertContact(array $data, ?User $user, array $address): void
    {
        $email = $data['email'] ?? $user?->email;
        $phone = $data['phone'] ?? $address['phone'] ?? null;
        if (! $email && ! $phone) {
            throw new DomainException('Email or phone is required for checkout.', 422, 'contact_required');
        }
    }
}
