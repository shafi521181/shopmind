<?php

namespace App\Services\Pos;

use App\Models\PosCart;
use App\Models\PosRegister;
use App\Models\PosSale;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Support\Carbon;

/**
 * Builds the receipt snapshot stored on the sale. Only data printed on a
 * counter receipt is included — no customer contact details.
 */
class PosReceiptBuilder
{
    public function __construct(
        private readonly PosCatalogService $catalog,
        private readonly PosReceiptTextLayout $textLayout,
    ) {}

    /**
     * @param  array{payment_method: string, payment_status: string, tendered: int, change: int}  $payment
     * @return array<string, mixed>
     */
    public function build(
        string $receiptNumber,
        string $orderNumber,
        PosCart $cart,
        ?PosRegister $register,
        User $cashier,
        ?User $customer,
        array $payment,
        Carbon $soldAt,
    ): array {
        $store = $this->store();
        $cart->loadMissing('lines.variant');

        return [
            'receipt_number' => $receiptNumber,
            'order_number' => $orderNumber,
            'sold_at' => $soldAt->toIso8601String(),
            'timezone' => $store['timezone'],
            'store' => [
                'name' => $store['name'],
                'address' => $store['address'],
                'phone' => $store['phone'],
            ],
            'register_code' => $register?->code,
            'register_name' => $register?->name,
            'cashier_id' => $cashier->id,
            'cashier_name' => PosPresenter::receiptCustomerName($cashier),
            'customer_label' => PosPresenter::receiptCustomerName($customer),
            'lines' => $cart->lines->sortBy('id')->values()->map(fn ($l) => [
                'sku' => $l->sku,
                'name' => $l->name_snapshot,
                'variant_label' => $l->variant ? $this->catalog->variantLabel($l->variant) : null,
                'qty' => (int) $l->quantity,
                'unit_price_amount_minor' => (int) $l->unit_price_amount_minor,
                'line_total_amount_minor' => (int) $l->line_total_amount_minor,
            ])->all(),
            'subtotal_amount_minor' => (int) $cart->subtotal_amount_minor,
            'discounts' => array_values(array_filter([
                $cart->campaign_discount_amount_minor > 0 ? ['label' => 'Promotion', 'amount_minor' => (int) $cart->campaign_discount_amount_minor] : null,
                $cart->coupon_discount_amount_minor > 0 ? ['label' => 'Coupon '.$cart->coupon_code, 'amount_minor' => (int) $cart->coupon_discount_amount_minor] : null,
                $cart->manual_discount_amount_minor > 0 ? ['label' => 'Store discount', 'amount_minor' => (int) $cart->manual_discount_amount_minor] : null,
            ])),
            'discount_amount_minor' => (int) $cart->discount_amount_minor,
            'tax_amount_minor' => (int) $cart->tax_amount_minor,
            'tax_rate_bps' => (int) config('shopmind.commerce.tax_rate_bps', 0),
            'total_amount_minor' => (int) $cart->total_amount_minor,
            'payment_method' => $payment['payment_method'],
            'payment_status' => $payment['payment_status'],
            'amount_tendered_minor' => $payment['tendered'],
            'change_amount_minor' => $payment['change'],
            'currency_code' => $cart->currency_code,
        ];
    }

    /**
     * Receipt view = immutable sale snapshot + live return summary.
     *
     * @return array<string, mixed>
     */
    public function present(PosSale $sale): array
    {
        $sale->loadMissing('returns');
        $payload = $sale->receipt_payload ?? [];
        if (! isset($payload['store'])) {
            $store = $this->store();
            $payload['store'] = ['name' => $store['name'], 'address' => $store['address'], 'phone' => $store['phone']];
            $payload['timezone'] = $store['timezone'];
        }
        $payload['payment_status'] ??= 'paid';
        $payload['returns'] = $sale->returns->sortBy('id')->values()->map(fn ($r) => [
            'return_ref' => $r->return_ref,
            'type' => $r->type,
            'refund_amount_minor' => (int) $r->refund_amount_minor,
            'refund_method' => $r->refund_method,
            'processed_at' => $r->processed_at?->toIso8601String(),
        ])->all();
        $payload['refunded_amount_minor'] = (int) $sale->refunded_amount_minor;
        $payload['sale_status'] = $sale->status;

        return $payload;
    }

    /**
     * @return array{name: string, address: string|null, phone: string|null, timezone: string}
     */
    private function store(): array
    {
        $values = Setting::query()->where('group', 'store')->pluck('value', 'key');
        $scalar = function ($v): ?string {
            if (is_array($v)) {
                $v = $v['value'] ?? $v['tz'] ?? $v['line1'] ?? null;
            }

            return is_string($v) && trim($v) !== '' ? trim($v) : null;
        };

        return [
            'name' => $scalar($values['name'] ?? null) ?? (string) config('app.name', 'ShopMind AI'),
            'address' => $scalar($values['address'] ?? null),
            'phone' => $scalar($values['contact_phone'] ?? null),
            'timezone' => $scalar($values['timezone'] ?? null) ?? 'Asia/Dhaka',
        ];
    }
}
