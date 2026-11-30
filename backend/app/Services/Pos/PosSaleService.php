<?php

namespace App\Services\Pos;

use App\Enums\FulfillmentStatus;
use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\ShippingStatus;
use App\Exceptions\DomainException;
use App\Models\Coupon;
use App\Models\CouponRedemption;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PaymentAttempt;
use App\Models\PosCart;
use App\Models\PosSale;
use App\Models\PosShift;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Services\Commerce\OrderTimelineService;
use App\Services\Inventory\ReservationService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * POS checkout reuses shared orders + inventory — no separate stock ledger.
 */
class PosSaleService
{
    /**
     * Methods with an implemented, verifiable in-store settlement path.
     * Cash is counted at the till and reconciled at shift close.
     */
    public const SETTLEABLE_METHODS = ['cash'];

    public function __construct(
        private readonly PosCartService $carts,
        private readonly ReservationService $reservations,
        private readonly OrderTimelineService $timeline,
        private readonly AuditLogger $audit,
        private readonly PosReceiptBuilder $receipts,
    ) {}

    /**
     * @return list<array{code: string, label: string, available: bool, reason: string|null}>
     */
    public function paymentMethods(): array
    {
        $out = [];
        foreach ((array) config('shopmind.pos.payment_methods', []) as $code => $cfg) {
            $available = in_array($code, self::SETTLEABLE_METHODS, true) && (bool) ($cfg['available'] ?? false);
            $out[] = [
                'code' => (string) $code,
                'label' => (string) ($cfg['label'] ?? $code),
                'available' => $available,
                'reason' => $available ? null : (string) ($cfg['reason'] ?? 'Not configured for in-store sales.'),
            ];
        }

        return $out;
    }

    /**
     * @param  array{
     *     payment_method: string,
     *     amount_tendered_minor?: int|null,
     *     idempotency_key?: string|null,
     *     expected_total_amount_minor?: int|null,
     *     is_offline_origin?: bool
     * }  $data
     */
    public function checkout(PosCart $cart, PosShift $shift, array $data, User $cashier): PosSale
    {
        if (! $shift->isOpen()) {
            throw new DomainException('Shift is closed.', 422, 'shift_closed');
        }

        $paidCart = PosCart::query()->whereKey($cart->id)->where('status', 'paid')->first();
        if ($paidCart) {
            $sale = PosSale::query()->where('pos_cart_id', $paidCart->id)->first();
            if ($sale) {
                return $sale->load(['order.items', 'cart.lines']);
            }
        }

        if (! empty($data['idempotency_key'])) {
            $byKey = Order::query()->where('idempotency_key', $data['idempotency_key'])->first();
            if ($byKey) {
                $sale = PosSale::query()->where('order_id', $byKey->id)->first();
                if ($sale && (int) $sale->pos_cart_id === (int) $cart->id) {
                    return $sale->load(['order.items', 'cart.lines']);
                }
                throw new DomainException('Idempotency key was already used for a different sale.', 409, 'idempotency_key_conflict');
            }
        }

        if ((int) $cart->pos_shift_id !== (int) $shift->id) {
            throw new DomainException('Cart belongs to a different shift.', 422, 'shift_mismatch');
        }
        if (! $cart->isOpen() || $cart->lines()->count() < 1) {
            throw new DomainException('POS cart is empty or closed.', 422, 'pos_cart_empty');
        }

        $method = (string) ($data['payment_method'] ?? 'cash');
        $methodCfg = collect($this->paymentMethods())->firstWhere('code', $method);
        if ($methodCfg === null) {
            throw new DomainException('Unsupported POS payment method.', 422, 'invalid_payment_method');
        }
        if (! $methodCfg['available']) {
            // Never record an unverified electronic payment as paid.
            throw new DomainException((string) $methodCfg['reason'], 422, 'payment_method_unavailable');
        }

        return DB::transaction(function () use ($cart, $shift, $data, $cashier, $method) {
            /** @var PosCart $locked */
            $locked = PosCart::query()->whereKey($cart->id)->lockForUpdate()->firstOrFail();
            if ($locked->status === 'paid') {
                return PosSale::query()->where('pos_cart_id', $locked->id)->firstOrFail()->load(['order.items', 'cart.lines']);
            }
            if (! $locked->isOpen()) {
                throw new DomainException('POS cart is not open.', 422, 'pos_cart_closed');
            }

            // Re-price from live catalog + revalidate promotions; never trust client totals.
            $locked = $this->carts->recalculate($locked, strict: true);

            $warehouseId = $this->carts->warehouseIdFor($shift);
            if (! $warehouseId) {
                throw new DomainException('No warehouse for POS inventory validation.', 422, 'warehouse_missing');
            }

            // Shared inventory validation — never bypass.
            $this->carts->assertInventoryForCart($locked, $warehouseId);

            $total = (int) $locked->total_amount_minor;
            if ($total < 0 || (int) $locked->subtotal_amount_minor < 0 || (int) $locked->discount_amount_minor < 0) {
                throw new DomainException('Sale totals cannot be negative.', 422, 'negative_total');
            }
            foreach ($locked->lines as $line) {
                if ((int) $line->unit_price_amount_minor < 0 || (int) $line->line_total_amount_minor < 0) {
                    throw new DomainException('Sale line amounts cannot be negative.', 422, 'negative_total');
                }
            }
            if (isset($data['expected_total_amount_minor']) && (int) $data['expected_total_amount_minor'] !== $total) {
                throw new DomainException(
                    'Cart total changed after revalidation. Review the updated total before charging.',
                    409,
                    'pos_total_changed',
                    ['total_amount_minor' => [(string) $total]],
                );
            }

            $tendered = (int) ($data['amount_tendered_minor'] ?? $total);
            if ($tendered < $total) {
                throw new DomainException('Cash tendered is less than total.', 422, 'insufficient_tender');
            }
            if ($tendered < 0) {
                throw new DomainException('Tendered amount cannot be negative.', 422, 'negative_tender');
            }
            $change = max(0, $tendered - $total);

            $customer = $locked->customer_user_id ? User::query()->find($locked->customer_user_id) : null;
            $register = $shift->register()->first();

            $order = Order::query()->create([
                'order_number' => 'ORD-POS-'.now()->format('Ymd').'-'.strtoupper(Str::random(6)),
                'idempotency_key' => $data['idempotency_key'] ?? ('pos-cart-'.$locked->id),
                'user_id' => $customer?->id,
                'channel' => 'pos',
                'warehouse_id' => $warehouseId,
                'status' => OrderStatus::Placed,
                'payment_status' => PaymentStatus::Paid,
                'fulfillment_status' => FulfillmentStatus::Fulfilled,
                'shipping_status' => ShippingStatus::Delivered,
                'currency_code' => $locked->currency_code,
                'subtotal_amount_minor' => $locked->subtotal_amount_minor,
                'shipping_amount_minor' => 0,
                'discount_amount_minor' => $locked->discount_amount_minor,
                'tax_amount_minor' => $locked->tax_amount_minor,
                'total_amount_minor' => $total,
                'coupon_code' => $locked->coupon_code,
                'shipping_address_snapshot' => [
                    'name' => $customer?->name ?? 'POS Walk-in',
                    'phone' => $customer?->phone ?? 'N/A',
                    'line1' => 'In-store',
                    'district' => 'Dhaka',
                    'division' => 'Dhaka',
                    'country_code' => 'BD',
                ],
                'billing_address_snapshot' => null,
                'shipping_method_code' => 'pos_pickup',
                'payment_method_code' => $method,
                'placed_at' => now(),
            ]);

            foreach ($locked->lines as $line) {
                $reservation = $this->reservations->reserve([
                    'warehouse_id' => $warehouseId,
                    'product_variant_id' => $line->product_variant_id,
                    'quantity' => (int) $line->quantity,
                    'owner_type' => 'order',
                    'owner_id' => $order->id,
                    'idempotency_key' => 'pos-order-'.$order->id.'-variant-'.$line->product_variant_id,
                    'expires_at' => now()->addMinutes(15),
                ], $cashier);

                // Immediate consume — physical handoff at register.
                $this->reservations->convertToFulfillment($reservation, $cashier, 'pos-ful-'.$reservation->id);

                OrderItem::query()->create([
                    'order_id' => $order->id,
                    'product_variant_id' => $line->product_variant_id,
                    'inventory_reservation_id' => $reservation->id,
                    'sku' => $line->sku,
                    'name_snapshot' => $line->name_snapshot,
                    'quantity' => (int) $line->quantity,
                    'unit_price_amount_minor' => (int) $line->unit_price_amount_minor,
                    'line_total_amount_minor' => (int) $line->line_total_amount_minor,
                    'currency_code' => $locked->currency_code,
                ]);
            }

            if ($locked->coupon_code && $locked->coupon_discount_amount_minor > 0) {
                $coupon = Coupon::query()->where('code', $locked->coupon_code)->lockForUpdate()->first();
                if ($coupon) {
                    CouponRedemption::query()->create([
                        'coupon_id' => $coupon->id,
                        'order_id' => $order->id,
                        'user_id' => $customer?->id,
                        'discount_amount_minor' => (int) $locked->coupon_discount_amount_minor,
                        'currency_code' => $order->currency_code,
                        'redeemed_at' => now(),
                    ]);
                    $coupon->increment('redemption_count');
                }
            }

            PaymentAttempt::query()->create([
                'attempt_ref' => 'PAY-POS-'.strtoupper(Str::random(10)),
                'idempotency_key' => 'pay-pos-'.$order->idempotency_key,
                'order_id' => $order->id,
                'provider' => 'pos_register',
                'method_code' => $method,
                'status' => 'succeeded',
                'currency_code' => $order->currency_code,
                'amount_minor' => $total,
                'is_sandbox' => false,
                'provider_payload' => [
                    'note' => 'Cash tendered at POS register; reconciled at shift close.',
                    'amount_tendered_minor' => $tendered,
                    'change_amount_minor' => $change,
                    'register_id' => $shift->pos_register_id,
                ],
                'attempted_at' => now(),
            ]);

            $soldAt = now();
            $receiptNumber = 'RCPT-'.$soldAt->format('Ymd').'-'.strtoupper(Str::random(8));
            $receipt = $this->receipts->build(
                $receiptNumber,
                $order->order_number,
                $locked,
                $register,
                $cashier,
                $customer,
                ['payment_method' => $method, 'payment_status' => 'paid', 'tendered' => $tendered, 'change' => $change],
                $soldAt,
            );

            $sale = PosSale::query()->create([
                'pos_sale_ref' => 'PS-'.strtoupper(Str::random(10)),
                'pos_shift_id' => $shift->id,
                'pos_cart_id' => $locked->id,
                'order_id' => $order->id,
                'cashier_id' => $cashier->id,
                'customer_user_id' => $customer?->id,
                'currency_code' => $locked->currency_code,
                'total_amount_minor' => $total,
                'payment_method' => $method,
                'amount_tendered_minor' => $tendered,
                'change_amount_minor' => $change,
                'receipt_number' => $receiptNumber,
                'status' => 'completed',
                'is_offline_origin' => (bool) ($data['is_offline_origin'] ?? $locked->is_offline_origin),
                'receipt_payload' => $receipt,
                'sold_at' => $soldAt,
            ]);

            $locked->status = 'paid';
            $locked->synced_at = now();
            $locked->save();

            $this->timeline->record($order, 'status', null, OrderStatus::Placed->value, $cashier, 'POS sale');
            $this->timeline->record($order, 'payment_status', null, PaymentStatus::Paid->value, $cashier, 'POS cash payment recorded');
            $this->timeline->record($order, 'fulfillment_status', null, FulfillmentStatus::Fulfilled->value, $cashier, 'POS handoff');

            $this->audit->record('pos.sale.completed', $sale, null, [
                'order_id' => $order->id,
                'receipt_number' => $receiptNumber,
                'total_amount_minor' => $total,
                'discount_amount_minor' => (int) $locked->discount_amount_minor,
                'coupon_code' => $locked->coupon_code,
                'manual_discount_amount_minor' => (int) $locked->manual_discount_amount_minor,
                'customer_user_id' => $customer?->id,
                'payment_method' => $method,
            ], $cashier);

            return $sale->fresh(['order.items', 'cart.lines']);
        });
    }
}
