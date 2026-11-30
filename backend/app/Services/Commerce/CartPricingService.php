<?php

namespace App\Services\Commerce;

use App\Enums\ProductStatus;
use App\Enums\VariantStatus;
use App\Exceptions\DomainException;
use App\Models\Cart;
use App\Models\InventoryBalance;
use App\Models\ProductVariant;
use App\Models\User;
use App\Services\B2b\CorporatePricingService;
use App\Services\Promotions\PromotionEngine;

class CartPricingService
{
    public function __construct(
        private readonly CouponValidationService $coupons,
        private readonly ShippingQuoteService $shipping,
        private readonly PromotionEngine $promotions,
        private readonly CorporatePricingService $corporatePricing,
    ) {}

    /**
     * Server-authoritative totals — never trust browser amounts.
     * Eligible B2B buyers get corporate unit prices; guests/retail keep catalog.
     *
     * @param  array{shipping_method_code?: string|null, address?: array<string, mixed>|null}  $options
     * @return array{
     *     currency_code: string,
     *     lines: list<array<string, mixed>>,
     *     subtotal_amount_minor: int,
     *     discount_amount_minor: int,
     *     shipping_amount_minor: int,
     *     tax_amount_minor: int,
     *     total_amount_minor: int,
     *     coupon_code: string|null,
     *     pricing_context: array{company_id: int|null, channel: string},
     *     warnings: list<string>
     * }
     */
    public function recalculate(Cart $cart, array $options = []): array
    {
        $cart->loadMissing(['items.variant.product', 'user']);
        $lines = [];
        $subtotal = 0;
        $warnings = [];
        $user = $cart->user_id ? User::query()->find($cart->user_id) : null;
        $companyId = null;

        foreach ($cart->items as $item) {
            $variant = $item->variant;
            if (! $variant || $variant->trashed()) {
                throw new DomainException('Cart contains an invalid variant.', 422, 'invalid_cart_item');
            }

            $product = $variant->product;
            $resolved = $this->corporatePricing->resolveForUser($user, $variant, (int) $item->quantity);
            $livePrice = (int) $resolved['unit_price_amount_minor'];
            if (! empty($resolved['company_id'])) {
                $companyId = (int) $resolved['company_id'];
            }

            if ((int) $item->unit_price_amount_minor !== $livePrice) {
                $item->unit_price_amount_minor = $livePrice;
                $item->save();
                $warnings[] = "Price updated for SKU {$variant->sku}.";
            }

            if ($variant->status !== VariantStatus::Active) {
                $warnings[] = "Variant {$variant->sku} is not active.";
            }
            if (! $product || $product->status !== ProductStatus::Published || ! $product->isPubliclyVisible()) {
                $warnings[] = "Product for SKU {$variant->sku} is not publicly available.";
            }

            $lineTotal = $livePrice * (int) $item->quantity;
            $subtotal += $lineTotal;
            $lines[] = [
                'cart_item_id' => $item->id,
                'product_variant_id' => $variant->id,
                'sku' => $variant->sku,
                'name' => $variant->name,
                'quantity' => (int) $item->quantity,
                'unit_price_amount_minor' => $livePrice,
                'line_total_amount_minor' => $lineTotal,
                'currency_code' => $variant->currency_code,
                'pricing_source' => $resolved['pricing_source'],
            ];
        }

        $shippingAmount = 0;
        if (! empty($options['shipping_method_code']) && ! empty($options['address'])) {
            $quote = $this->shipping->quote($options['shipping_method_code'], $options['address']);
            $shippingAmount = $quote['amount_minor'];
        }

        $promo = $this->promotions->quote($subtotal, [
            'coupon_code' => $cart->coupon_code,
            'user_id' => $cart->user_id,
            'shipping_amount_minor' => $shippingAmount,
        ]);
        $discount = $promo['discount_amount_minor'];
        $shippingAmount = max(0, $shippingAmount - (int) $promo['shipping_discount_minor']);
        $warnings = array_merge($warnings, $promo['warnings']);
        if ($promo['display_disclaimer']) {
            $warnings[] = $promo['display_disclaimer'];
        }

        $taxable = max(0, $subtotal - $discount);
        $taxBps = (int) config('shopmind.commerce.tax_rate_bps', 0);
        $tax = (int) floor($taxable * $taxBps / 10000);
        $total = $taxable + $shippingAmount + $tax;

        return [
            'currency_code' => $cart->currency_code,
            'lines' => $lines,
            'subtotal_amount_minor' => $subtotal,
            'discount_amount_minor' => $discount,
            'shipping_amount_minor' => $shippingAmount,
            'tax_amount_minor' => $tax,
            'total_amount_minor' => $total,
            'coupon_code' => $cart->coupon_code,
            'promotion' => [
                'stacking_applied' => $promo['stacking_applied'],
                'campaign_discounts' => $promo['campaign_discounts'],
                'coupon_discount_amount_minor' => $promo['coupon_discount_amount_minor'],
                'campaign_discount_amount_minor' => $promo['campaign_discount_amount_minor'],
            ],
            'pricing_context' => [
                'company_id' => $companyId,
                'channel' => $companyId ? 'b2b' : 'storefront',
            ],
            'warnings' => $warnings,
        ];
    }

    public function assertInventoryAvailable(Cart $cart, int $warehouseId): void
    {
        $cart->loadMissing('items');
        foreach ($cart->items as $item) {
            $available = (int) InventoryBalance::query()
                ->where('warehouse_id', $warehouseId)
                ->where('product_variant_id', $item->product_variant_id)
                ->whereNull('warehouse_bin_id')
                ->get()
                ->sum(fn (InventoryBalance $b) => $b->available());

            if ($available === 0) {
                $available = (int) InventoryBalance::query()
                    ->where('warehouse_id', $warehouseId)
                    ->where('product_variant_id', $item->product_variant_id)
                    ->get()
                    ->sum(fn (InventoryBalance $b) => $b->available());
            }

            if ($available < (int) $item->quantity) {
                /** @var ProductVariant $variant */
                $variant = ProductVariant::query()->find($item->product_variant_id);
                throw new DomainException(
                    'Insufficient inventory for SKU '.($variant?->sku ?? $item->product_variant_id).'.',
                    422,
                    'insufficient_stock',
                    ['product_variant_id' => [$item->product_variant_id], 'available' => [$available]],
                );
            }
        }
    }
}
