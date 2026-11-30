<?php

namespace App\Services\Commerce\AbandonedCart;

use App\Enums\ProductStatus;
use App\Enums\VariantStatus;
use App\Models\Cart;
use App\Models\InventoryBalance;
use App\Models\ProductVariant;
use App\Services\B2b\CorporatePricingService;
use App\Services\Commerce\CartPricingService;

/**
 * Revalidate recovered cart lines against live catalog visibility, price and stock.
 * Does not invent availability — removes or clamps ineligible lines only.
 */
class CartRecoverySanitizer
{
    public function __construct(
        private readonly CorporatePricingService $corporatePricing,
        private readonly CartPricingService $pricing,
    ) {}

    /**
     * @return array{
     *     cart: Cart,
     *     removed: list<array{sku: string|null, reason: string}>,
     *     adjusted: list<array{sku: string|null, from: int, to: int, reason: string}>,
     *     warnings: list<string>
     * }
     */
    public function sanitize(Cart $cart): array
    {
        $cart->loadMissing(['items.variant.product', 'user']);
        $removed = [];
        $adjusted = [];
        $warehouseId = $cart->warehouse_id;

        foreach ($cart->items as $item) {
            /** @var ProductVariant|null $variant */
            $variant = $item->variant;
            $sku = $variant?->sku;

            if ($variant === null || $variant->trashed()) {
                $item->delete();
                $removed[] = ['sku' => $sku, 'reason' => 'invalid_variant'];
                continue;
            }

            $product = $variant->product;
            if ($variant->status !== VariantStatus::Active
                || $product === null
                || $product->status !== ProductStatus::Published
                || ! $product->isPubliclyVisible()) {
                $item->delete();
                $removed[] = ['sku' => $sku, 'reason' => 'unavailable'];
                continue;
            }

            $qty = (int) $item->quantity;
            // Only enforce stock when balances exist — missing rows mean untracked, not zero.
            if ($warehouseId && $this->hasStockRows((int) $warehouseId, (int) $variant->id)) {
                $available = $this->availableStock((int) $warehouseId, (int) $variant->id);
                if ($available <= 0) {
                    $item->delete();
                    $removed[] = ['sku' => $sku, 'reason' => 'out_of_stock'];
                    continue;
                }
                if ($available < $qty) {
                    $item->quantity = $available;
                    $adjusted[] = [
                        'sku' => $sku,
                        'from' => $qty,
                        'to' => $available,
                        'reason' => 'stock',
                    ];
                    $qty = $available;
                }
            }

            $resolved = $this->corporatePricing->resolveForUser($cart->user, $variant, $qty);
            $live = (int) $resolved['unit_price_amount_minor'];
            if ((int) $item->unit_price_amount_minor !== $live) {
                $item->unit_price_amount_minor = $live;
            }
            $item->save();
        }

        $fresh = $cart->fresh(['items.variant.product.media', 'user']);
        $pricing = $this->pricing->recalculate($fresh);

        return [
            'cart' => $fresh,
            'removed' => $removed,
            'adjusted' => $adjusted,
            'warnings' => $pricing['warnings'],
        ];
    }

    private function hasStockRows(int $warehouseId, int $variantId): bool
    {
        return InventoryBalance::query()
            ->where('warehouse_id', $warehouseId)
            ->where('product_variant_id', $variantId)
            ->exists();
    }

    private function availableStock(int $warehouseId, int $variantId): int
    {
        $available = (int) InventoryBalance::query()
            ->where('warehouse_id', $warehouseId)
            ->where('product_variant_id', $variantId)
            ->whereNull('warehouse_bin_id')
            ->get()
            ->sum(fn (InventoryBalance $b) => $b->available());

        if ($available === 0) {
            $available = (int) InventoryBalance::query()
                ->where('warehouse_id', $warehouseId)
                ->where('product_variant_id', $variantId)
                ->get()
                ->sum(fn (InventoryBalance $b) => $b->available());
        }

        return max(0, $available);
    }
}
