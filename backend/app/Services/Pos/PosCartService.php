<?php

namespace App\Services\Pos;

use App\Enums\ProductStatus;
use App\Enums\UserStatus;
use App\Enums\UserType;
use App\Enums\VariantStatus;
use App\Exceptions\DomainException;
use App\Models\InventoryBalance;
use App\Models\PosCart;
use App\Models\PosCartLine;
use App\Models\PosShift;
use App\Models\ProductVariant;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\Audit\AuditLogger;
use App\Services\Inventory\BalanceService;
use App\Services\Promotions\PromotionEngine;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PosCartService
{
    public function __construct(
        private readonly BalanceService $balances,
        private readonly PromotionEngine $promotions,
        private readonly AuditLogger $audit,
    ) {}

    public function openCart(PosShift $shift, User $cashier, bool $offlineOrigin = false, ?string $offlineClientId = null): PosCart
    {
        if (! $shift->isOpen()) {
            throw new DomainException('Cannot open cart on a closed shift.', 422, 'shift_closed');
        }

        return PosCart::query()->create([
            'cart_ref' => 'PC-'.strtoupper(Str::random(10)),
            'pos_shift_id' => $shift->id,
            'pos_register_id' => $shift->pos_register_id,
            'cashier_id' => $cashier->id,
            'status' => 'open',
            'currency_code' => $shift->currency_code ?? config('shopmind.pos.default_currency', 'BDT'),
            'is_offline_origin' => $offlineOrigin,
            'offline_client_id' => $offlineClientId,
        ]);
    }

    public function warehouseIdFor(PosShift $shift): ?int
    {
        $warehouseId = $shift->register?->warehouse_id
            ?? Warehouse::query()->active()->where('is_default', true)->value('id');

        return $warehouseId ? (int) $warehouseId : null;
    }

    /**
     * Exact SKU / barcode lookup — keyboard-wedge scanners terminate with Enter.
     * Unknown / ambiguous / inactive codes fail safely before cart mutation.
     *
     * @return array{variant: ProductVariant, available: int, warehouse_id: int|null, sellable: bool, out_of_stock: bool}
     */
    public function lookupSku(string $code, PosShift $shift): array
    {
        $code = trim($code);
        if ($code === '') {
            throw new DomainException('Scan code is empty.', 422, 'empty_scan_code');
        }

        $matches = ProductVariant::query()
            ->where(function ($q) use ($code) {
                $q->where('sku', $code)->orWhere('barcode', $code);
            })
            ->with('product')
            ->limit(5)
            ->get();

        if ($matches->isEmpty()) {
            throw new DomainException('SKU/barcode not found.', 404, 'sku_not_found');
        }

        if ($matches->count() > 1) {
            throw new DomainException(
                'Barcode/SKU matches multiple variants — resolve catalog ambiguity before selling.',
                409,
                'ambiguous_barcode',
            );
        }

        $variant = $matches->first();
        if (! $this->isSellable($variant)) {
            throw new DomainException(
                'This product or variant is inactive or unpublished.',
                422,
                'variant_unavailable',
            );
        }

        $warehouseId = $this->warehouseIdFor($shift);
        $available = $warehouseId ? $this->availableAt($warehouseId, $variant->id) : 0;

        return [
            'variant' => $variant,
            'available' => $available,
            'warehouse_id' => $warehouseId,
            'sellable' => true,
            'out_of_stock' => $available < 1,
        ];
    }

    public function availableAt(int $warehouseId, int $variantId): int
    {
        $balance = InventoryBalance::query()
            ->where('warehouse_id', $warehouseId)
            ->where('product_variant_id', $variantId)
            ->whereNull('warehouse_bin_id')
            ->first();

        return $balance ? $balance->available() : 0;
    }

    public function addLine(PosCart $cart, string $skuOrBarcode, int $quantity, PosShift $shift): PosCart
    {
        $lookup = $this->lookupSku($skuOrBarcode, $shift);

        return $this->addVariant($cart, $lookup['variant'], $quantity, $shift);
    }

    public function addVariant(PosCart $cart, ProductVariant $variant, int $quantity, PosShift $shift): PosCart
    {
        $this->assertEditable($cart);
        if ($quantity < 1) {
            throw new DomainException('Quantity must be at least 1.', 422, 'invalid_quantity');
        }
        $this->assertSellable($variant);
        $warehouseId = $this->requireWarehouse($shift);

        return DB::transaction(function () use ($cart, $variant, $quantity, $warehouseId) {
            $balance = $this->balances->lockOrCreate($warehouseId, $variant->id, null);
            $line = PosCartLine::query()
                ->where('pos_cart_id', $cart->id)
                ->where('product_variant_id', $variant->id)
                ->lockForUpdate()
                ->first();
            $existingQty = $line ? (int) $line->quantity : 0;

            $this->balances->assertAvailable($balance, $existingQty + $quantity);

            $price = (int) $variant->price_amount_minor;
            if ($line) {
                $line->quantity = $existingQty + $quantity;
                $line->unit_price_amount_minor = $price;
                $line->line_total_amount_minor = $line->quantity * $price;
                $line->save();
            } else {
                PosCartLine::query()->create([
                    'pos_cart_id' => $cart->id,
                    'product_variant_id' => $variant->id,
                    'sku' => $variant->sku,
                    'name_snapshot' => $this->lineName($variant),
                    'quantity' => $quantity,
                    'unit_price_amount_minor' => $price,
                    'line_total_amount_minor' => $price * $quantity,
                ]);
            }

            return $this->recalculate($cart->fresh());
        });
    }

    public function updateLineQuantity(PosCart $cart, PosCartLine $line, int $quantity, PosShift $shift): PosCart
    {
        $this->assertEditable($cart);
        $this->assertLineBelongs($cart, $line);
        if ($quantity < 1 || $quantity > 9999) {
            throw new DomainException('Quantity must be between 1 and 9999.', 422, 'invalid_quantity');
        }
        $warehouseId = $this->requireWarehouse($shift);

        return DB::transaction(function () use ($cart, $line, $quantity, $warehouseId) {
            $balance = $this->balances->lockOrCreate($warehouseId, (int) $line->product_variant_id, null);
            $this->balances->assertAvailable($balance, $quantity);

            $line->quantity = $quantity;
            $line->line_total_amount_minor = $quantity * (int) $line->unit_price_amount_minor;
            $line->save();

            return $this->recalculate($cart->fresh());
        });
    }

    public function removeLine(PosCart $cart, PosCartLine $line): PosCart
    {
        $this->assertEditable($cart);
        $this->assertLineBelongs($cart, $line);
        $line->delete();

        return $this->recalculate($cart->fresh());
    }

    public function clear(PosCart $cart, User $actor): PosCart
    {
        $this->assertEditable($cart);
        $count = $cart->lines()->count();
        $cart->lines()->delete();
        $cart->coupon_code = null;
        $this->clearManualDiscountFields($cart);
        $cart->save();

        $this->audit->record('pos.cart.cleared', $cart, ['line_count' => $count], ['line_count' => 0], $actor);

        return $this->recalculate($cart->fresh());
    }

    public function assignCustomer(PosCart $cart, ?User $customer): PosCart
    {
        $this->assertEditable($cart);
        if ($customer !== null && ($customer->type !== UserType::Customer || $customer->status !== UserStatus::Active)) {
            throw new DomainException('Only active customer accounts can be attached to a sale.', 422, 'customer_invalid');
        }
        $cart->customer_user_id = $customer?->id;
        $cart->save();

        return $this->recalculate($cart->fresh());
    }

    public function applyCoupon(PosCart $cart, string $code): PosCart
    {
        $this->assertEditable($cart);
        $code = strtoupper(trim($code));
        if ($code === '') {
            throw new DomainException('Enter a coupon code.', 422, 'coupon_required');
        }

        return DB::transaction(function () use ($cart, $code) {
            $cart->coupon_code = $code;
            $cart->save();

            // Strict: an invalid / ineligible coupon throws and rolls back.
            return $this->recalculate($cart->fresh(), strict: true);
        });
    }

    public function removeCoupon(PosCart $cart): PosCart
    {
        $this->assertEditable($cart);
        $cart->coupon_code = null;
        $cart->save();

        return $this->recalculate($cart->fresh());
    }

    public function applyManualDiscount(PosCart $cart, string $type, int $value, string $reason, User $actor): PosCart
    {
        $this->assertEditable($cart);
        if (! $actor->hasPermission('pos.manage')) {
            throw new DomainException('Manual discounts require POS manager permission.', 403, 'manual_discount_forbidden');
        }
        if (! in_array($type, ['fixed', 'percent'], true) || $value < 1) {
            throw new DomainException('Discount must be a positive fixed amount or percentage.', 422, 'manual_discount_invalid');
        }
        if ($type === 'percent' && $value > 10000) {
            throw new DomainException('Percentage cannot exceed 100%.', 422, 'manual_discount_invalid');
        }
        $reason = trim($reason);
        if ($reason === '') {
            throw new DomainException('A reason is required for manual discounts.', 422, 'manual_discount_reason_required');
        }

        $subtotal = (int) $cart->lines()->sum('line_total_amount_minor');
        if ($subtotal <= 0) {
            throw new DomainException('Add items before applying a discount.', 422, 'cart_empty');
        }
        $amount = $this->manualAmount($type, $value, $subtotal);
        $cap = $this->manualCap($subtotal);
        if ($amount > $cap) {
            throw new DomainException(
                'Manual discount exceeds the allowed limit of '.number_format($this->maxManualBps() / 100, 2).'% of subtotal.',
                422,
                'manual_discount_exceeds_limit',
            );
        }

        $before = $cart->only(['manual_discount_type', 'manual_discount_value']);
        $cart->manual_discount_type = $type;
        $cart->manual_discount_value = $value;
        $cart->manual_discount_reason = mb_substr($reason, 0, 255);
        $cart->manual_discount_by = $actor->id;
        $cart->save();

        $this->audit->record('pos.cart.manual_discount_applied', $cart, $before, [
            'manual_discount_type' => $type,
            'manual_discount_value' => $value,
            'amount_minor' => $amount,
            'reason' => $cart->manual_discount_reason,
        ], $actor);

        return $this->recalculate($cart->fresh());
    }

    public function removeManualDiscount(PosCart $cart, User $actor): PosCart
    {
        $this->assertEditable($cart);
        if ($cart->manual_discount_type !== null) {
            $before = $cart->only(['manual_discount_type', 'manual_discount_value']);
            $this->clearManualDiscountFields($cart);
            $cart->save();
            $this->audit->record('pos.cart.manual_discount_removed', $cart, $before, null, $actor);
        }

        return $this->recalculate($cart->fresh());
    }

    public function hold(PosCart $cart, ?string $label, User $actor): PosCart
    {
        if (! $cart->isOpen()) {
            throw new DomainException('Only an open cart can be held.', 422, 'cart_closed');
        }
        if ($cart->lines()->count() === 0) {
            throw new DomainException('Cannot hold an empty cart.', 422, 'cart_empty');
        }
        $cart->status = 'held';
        $cart->held_at = now();
        $cart->hold_label = $label !== null && trim($label) !== '' ? mb_substr(trim($label), 0, 80) : null;
        $cart->pos_register_id = $cart->pos_register_id ?? $cart->shift?->pos_register_id;
        $cart->save();

        $this->audit->record('pos.cart.held', $cart, ['status' => 'open'], ['status' => 'held', 'hold_label' => $cart->hold_label], $actor);

        return $cart->fresh(['lines']);
    }

    /**
     * Held carts never reserve stock; resume moves the cart onto the cashier's
     * open shift and re-prices every line from live catalog prices.
     */
    public function resume(PosCart $cart, PosShift $shift, User $actor): PosCart
    {
        if ($cart->status !== 'held') {
            throw new DomainException('Only held carts can be resumed.', 422, 'cart_not_held');
        }
        if (! $shift->isOpen()) {
            throw new DomainException('Resume requires an open shift.', 422, 'shift_closed');
        }
        $registerId = $cart->pos_register_id ?? $cart->shift?->pos_register_id;
        if ($registerId !== null && (int) $registerId !== (int) $shift->pos_register_id) {
            throw new DomainException('Held cart belongs to another register.', 422, 'register_mismatch');
        }

        $before = ['status' => 'held', 'hold_label' => $cart->hold_label];
        $cart->status = 'open';
        $cart->held_at = null;
        $cart->hold_label = null;
        $cart->pos_shift_id = $shift->id;
        $cart->cashier_id = $actor->id;
        $cart->save();

        $this->audit->record('pos.cart.resumed', $cart, $before, ['status' => 'open', 'pos_shift_id' => $shift->id], $actor);

        return $this->recalculate($cart->fresh());
    }

    public function void(PosCart $cart, User $actor): PosCart
    {
        if (! in_array($cart->status, ['open', 'held'], true)) {
            throw new DomainException('Only open or held carts can be discarded.', 422, 'cart_closed');
        }
        $before = $cart->status;
        $cart->status = 'void';
        $cart->save();

        $this->audit->record('pos.cart.voided', $cart, ['status' => $before], ['status' => 'void'], $actor);

        return $cart->fresh(['lines']);
    }

    /**
     * Server-authoritative totals. Re-prices every line from the live variant price,
     * applies POS-eligible promotions, a capped manual discount and configured tax.
     * Non-strict mode drops a no-longer-valid coupon with a warning instead of failing.
     */
    public function recalculate(PosCart $cart, bool $strict = false): PosCart
    {
        $warnings = [];
        $cart->load('lines.variant.product');

        $subtotal = 0;
        foreach ($cart->lines as $line) {
            $variant = $line->variant;
            if ($variant !== null) {
                $livePrice = (int) $variant->price_amount_minor;
                if ($livePrice !== (int) $line->unit_price_amount_minor) {
                    $warnings[] = "Price for {$line->sku} updated to the current catalog price.";
                    $line->unit_price_amount_minor = $livePrice;
                }
                if (! $this->isSellable($variant)) {
                    $warnings[] = "{$line->sku} is no longer available for sale.";
                }
            }
            $line->line_total_amount_minor = (int) $line->unit_price_amount_minor * (int) $line->quantity;
            if ($line->isDirty()) {
                $line->save();
            }
            $subtotal += (int) $line->line_total_amount_minor;
        }

        $context = [
            'channel' => 'pos',
            'coupon_code' => $cart->coupon_code,
            'user_id' => $cart->customer_user_id,
            'shipping_amount_minor' => 0,
        ];
        if ($subtotal <= 0) {
            $context['coupon_code'] = null;
        }
        try {
            $promo = $this->promotions->quote($subtotal, $context);
        } catch (DomainException $e) {
            if ($strict) {
                throw $e;
            }
            $warnings[] = "Coupon {$cart->coupon_code} removed: {$e->getMessage()}";
            $cart->coupon_code = null;
            $context['coupon_code'] = null;
            $promo = $this->promotions->quote($subtotal, $context);
        }
        if ($cart->coupon_code && $subtotal > 0 && $promo['coupon'] === null) {
            if ($strict) {
                throw new DomainException('Coupon is not combinable with the active campaign discount.', 422, 'coupon_not_stackable');
            }
            $warnings[] = "Coupon {$cart->coupon_code} not applied (stacking policy).";
        }
        foreach ($promo['warnings'] as $w) {
            $warnings[] = $w;
        }

        $promoDiscount = (int) $promo['discount_amount_minor'];
        $manual = 0;
        if ($cart->manual_discount_type !== null && $subtotal > 0) {
            $manual = min(
                $this->manualAmount((string) $cart->manual_discount_type, (int) $cart->manual_discount_value, $subtotal),
                $this->manualCap($subtotal),
                max(0, $subtotal - $promoDiscount),
            );
        }

        $discount = min($subtotal, $promoDiscount + $manual);
        $taxable = max(0, $subtotal - $discount);
        $tax = (int) floor($taxable * $this->taxBps() / 10000);

        $cart->subtotal_amount_minor = $subtotal;
        $cart->campaign_discount_amount_minor = (int) ($promo['campaign_discount_amount_minor'] ?? 0);
        $cart->coupon_discount_amount_minor = (int) ($promo['coupon_discount_amount_minor'] ?? 0);
        $cart->manual_discount_amount_minor = $manual;
        $cart->discount_amount_minor = $discount;
        $cart->tax_amount_minor = $tax;
        $cart->total_amount_minor = $taxable + $tax;
        $cart->save();

        $fresh = $cart->fresh(['lines']);
        $fresh->pricingWarnings = array_values(array_unique($warnings));

        return $fresh;
    }

    public function assertInventoryForCart(PosCart $cart, int $warehouseId): void
    {
        $cart->load('lines.variant.product');
        foreach ($cart->lines as $line) {
            if ($line->variant === null || ! $this->isSellable($line->variant)) {
                throw new DomainException("{$line->sku} is no longer available for sale.", 422, 'variant_unavailable');
            }
            $balance = $this->balances->lockOrCreate($warehouseId, (int) $line->product_variant_id, null);
            $this->balances->assertAvailable($balance, (int) $line->quantity);
        }
    }

    public function isSellable(ProductVariant $variant): bool
    {
        $product = $variant->product;

        return $variant->status === VariantStatus::Active
            && $product !== null
            && $product->deleted_at === null
            && $product->status === ProductStatus::Published;
    }

    public function taxBps(): int
    {
        return max(0, (int) config('shopmind.commerce.tax_rate_bps', 0));
    }

    public function maxManualBps(): int
    {
        return max(0, min(10000, (int) config('shopmind.pos.max_manual_discount_bps', 2000)));
    }

    private function manualAmount(string $type, int $value, int $subtotal): int
    {
        return $type === 'percent'
            ? (int) floor($subtotal * min($value, 10000) / 10000)
            : min($value, $subtotal);
    }

    private function manualCap(int $subtotal): int
    {
        return (int) floor($subtotal * $this->maxManualBps() / 10000);
    }

    private function clearManualDiscountFields(PosCart $cart): void
    {
        $cart->manual_discount_type = null;
        $cart->manual_discount_value = null;
        $cart->manual_discount_reason = null;
        $cart->manual_discount_by = null;
    }

    private function assertSellable(ProductVariant $variant): void
    {
        $variant->loadMissing('product');
        if (! $this->isSellable($variant)) {
            throw new DomainException('This product or variant is not available for sale.', 422, 'variant_unavailable');
        }
    }

    private function assertEditable(PosCart $cart): void
    {
        if (! $cart->isOpen()) {
            throw new DomainException('Cart is not open.', 422, 'cart_closed');
        }
    }

    private function assertLineBelongs(PosCart $cart, PosCartLine $line): void
    {
        if ((int) $line->pos_cart_id !== (int) $cart->id) {
            throw new DomainException('Line does not belong to this cart.', 404, 'line_not_found');
        }
    }

    private function requireWarehouse(PosShift $shift): int
    {
        $warehouseId = $this->warehouseIdFor($shift);
        if (! $warehouseId) {
            throw new DomainException('Register has no warehouse for inventory validation.', 422, 'warehouse_missing');
        }

        return $warehouseId;
    }

    private function lineName(ProductVariant $variant): string
    {
        $productName = (string) ($variant->product?->name ?? '');
        $variantName = trim((string) $variant->name);
        if ($productName === '') {
            return $variantName !== '' ? $variantName : (string) $variant->sku;
        }
        if ($variantName === '' || strcasecmp($variantName, $productName) === 0 || strcasecmp($variantName, 'Default') === 0) {
            return $productName;
        }

        return mb_substr($productName.' — '.$variantName, 0, 255);
    }
}
