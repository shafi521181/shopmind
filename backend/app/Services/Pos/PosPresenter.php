<?php

namespace App\Services\Pos;

use App\Models\PosCart;
use App\Models\User;

/**
 * JSON shapes for the register UI. Customer contact data is always masked.
 */
class PosPresenter
{
    public function __construct(
        private readonly PosCartService $carts,
        private readonly PosCatalogService $catalog,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function cart(PosCart $cart, ?User $actor = null): array
    {
        $cart->loadMissing(['lines.variant.product', 'customer', 'shift.register']);
        $warehouseId = $cart->shift ? $this->carts->warehouseIdFor($cart->shift) : null;

        $lines = $cart->lines->sortBy('id')->values()->map(function ($line) use ($warehouseId) {
            $variant = $line->variant;

            return [
                'id' => $line->id,
                'product_variant_id' => $line->product_variant_id,
                'product_id' => $variant?->product_id,
                'sku' => $line->sku,
                'name_snapshot' => $line->name_snapshot,
                'product_name' => $variant?->product?->name ?? $line->name_snapshot,
                'variant_label' => $variant ? $this->catalog->variantLabel($variant) : null,
                'image_url' => $variant ? $this->catalog->primaryImageFor($variant) : null,
                'quantity' => (int) $line->quantity,
                'unit_price_amount_minor' => (int) $line->unit_price_amount_minor,
                'line_total_amount_minor' => (int) $line->line_total_amount_minor,
                'available' => $warehouseId ? $this->carts->availableAt($warehouseId, (int) $line->product_variant_id) : null,
                'sellable' => $variant ? $this->carts->isSellable($variant) : false,
            ];
        })->all();

        return [
            'id' => $cart->id,
            'cart_ref' => $cart->cart_ref,
            'status' => $cart->status,
            'pos_shift_id' => $cart->pos_shift_id,
            'pos_register_id' => $cart->pos_register_id ?? $cart->shift?->pos_register_id,
            'currency_code' => $cart->currency_code,
            'customer' => $cart->customer ? $this->customer($cart->customer) : null,
            'coupon_code' => $cart->coupon_code,
            'manual_discount' => $cart->manual_discount_type ? [
                'type' => $cart->manual_discount_type,
                'value' => (int) $cart->manual_discount_value,
                'reason' => $cart->manual_discount_reason,
            ] : null,
            'subtotal_amount_minor' => (int) $cart->subtotal_amount_minor,
            'campaign_discount_amount_minor' => (int) $cart->campaign_discount_amount_minor,
            'coupon_discount_amount_minor' => (int) $cart->coupon_discount_amount_minor,
            'manual_discount_amount_minor' => (int) $cart->manual_discount_amount_minor,
            'discount_amount_minor' => (int) $cart->discount_amount_minor,
            'tax_amount_minor' => (int) $cart->tax_amount_minor,
            'tax_rate_bps' => $this->carts->taxBps(),
            'shipping_amount_minor' => 0,
            'total_amount_minor' => (int) $cart->total_amount_minor,
            'item_count' => (int) $cart->lines->sum('quantity'),
            'lines' => $lines,
            'held_at' => $cart->held_at?->toIso8601String(),
            'hold_label' => $cart->hold_label,
            'updated_at' => $cart->updated_at?->toIso8601String(),
            'warnings' => $cart->pricingWarnings,
            'permissions' => [
                'manual_discount' => (bool) $actor?->hasPermission('pos.manage'),
                'max_manual_discount_bps' => $this->carts->maxManualBps(),
            ],
        ];
    }

    /**
     * @return array{id: int, name: string, email_masked: string|null, phone_masked: string|null}
     */
    public function customer(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email_masked' => self::maskEmail($user->email),
            'phone_masked' => self::maskPhone($user->phone),
        ];
    }

    public static function maskEmail(?string $email): ?string
    {
        if ($email === null || ! str_contains($email, '@')) {
            return null;
        }
        [$local, $domain] = explode('@', $email, 2);

        return mb_substr($local, 0, min(2, mb_strlen($local))).str_repeat('*', max(3, mb_strlen($local) - 2)).'@'.$domain;
    }

    public static function maskPhone(?string $phone): ?string
    {
        if ($phone === null || trim($phone) === '') {
            return null;
        }
        $len = mb_strlen($phone);
        if ($len <= 4) {
            return str_repeat('*', $len);
        }

        return mb_substr($phone, 0, min(5, $len - 3)).str_repeat('*', max(1, $len - min(5, $len - 3) - 3)).mb_substr($phone, -3);
    }

    /**
     * Receipt-safe customer label: first name + initial only.
     */
    public static function receiptCustomerName(?User $user): string
    {
        if ($user === null) {
            return 'Walk-in customer';
        }
        $parts = preg_split('/\s+/', trim($user->name)) ?: [];
        $first = $parts[0] ?? 'Customer';
        $initial = isset($parts[1]) ? ' '.mb_strtoupper(mb_substr($parts[1], 0, 1)).'.' : '';

        return $first.$initial;
    }
}
