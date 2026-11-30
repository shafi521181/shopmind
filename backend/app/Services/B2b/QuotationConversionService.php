<?php

namespace App\Services\B2b;

use App\Enums\FulfillmentStatus;
use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Enums\ShippingStatus;
use App\Exceptions\DomainException;
use App\Models\Company;
use App\Models\Invoice;
use App\Models\InvoiceLine;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\PaymentAttempt;
use App\Models\Quotation;
use App\Models\Receivable;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\Audit\AuditLogger;
use App\Services\Commerce\OrderTimelineService;
use App\Services\Finance\CreditLimitService;
use App\Services\Inventory\ReservationService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Idempotent quotation → order conversion. Reuses shared inventory + order services.
 * Buyer PO reference stays on RFQ — never treated as supplier procurement PO.
 */
class QuotationConversionService
{
    public function __construct(
        private readonly CreditLimitService $credit,
        private readonly ReservationService $reservations,
        private readonly OrderTimelineService $timeline,
        private readonly AuditLogger $audit,
    ) {}

    public function convert(Quotation $quotation, array $data, ?User $actor = null): Order
    {
        $idempotencyKey = $data['idempotency_key'] ?? null;

        if ($idempotencyKey) {
            $byKey = Quotation::query()->where('idempotency_key', $idempotencyKey)->first();
            if ($byKey?->converted_order_id) {
                return Order::query()->with(['items', 'company'])->findOrFail($byKey->converted_order_id);
            }
        }

        if ($quotation->converted_order_id) {
            return Order::query()->with(['items', 'company'])->findOrFail($quotation->converted_order_id);
        }

        if ($quotation->workflow_status !== 'accepted') {
            throw new DomainException('Only accepted quotations can convert to orders.', 422, 'quote_not_accepted');
        }

        if ($quotation->valid_until && $quotation->valid_until->isPast()) {
            throw new DomainException('Quotation has expired.', 422, 'quote_expired');
        }

        $quotation->load(['lines.variant', 'company', 'rfq']);
        $company = $quotation->company ?? Company::query()->findOrFail($quotation->company_id);

        return DB::transaction(function () use ($quotation, $company, $data, $actor, $idempotencyKey) {
            /** @var Quotation $locked */
            $locked = Quotation::query()->whereKey($quotation->id)->lockForUpdate()->firstOrFail();

            if ($locked->converted_order_id) {
                return Order::query()->with(['items', 'company'])->findOrFail($locked->converted_order_id);
            }

            if ($idempotencyKey) {
                $existing = Quotation::query()
                    ->where('idempotency_key', $idempotencyKey)
                    ->whereNotNull('converted_order_id')
                    ->first();
                if ($existing) {
                    return Order::query()->with(['items', 'company'])->findOrFail($existing->converted_order_id);
                }
                $locked->idempotency_key = $idempotencyKey;
            }

            $total = (int) $locked->total_amount_minor;
            $this->credit->reserveExposure($company, $total);

            $warehouseId = (int) ($data['warehouse_id']
                ?? Warehouse::query()->active()->where('is_default', true)->value('id')
                ?? Warehouse::query()->active()->value('id'));

            if (! $warehouseId) {
                throw new DomainException('No active warehouse configured.', 422, 'warehouse_missing');
            }

            $address = $data['shipping_address'] ?? [
                'name' => $company->name,
                'phone' => $company->billing_email ?? '00000000000',
                'line1' => 'Corporate delivery',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
                'country_code' => 'BD',
            ];

            $order = Order::query()->create([
                'order_number' => 'ORD-B2B-'.now()->format('Ymd').'-'.strtoupper(Str::random(6)),
                'idempotency_key' => $idempotencyKey ?? ('b2b-quote-'.$locked->id),
                'user_id' => $actor?->id,
                'company_id' => $company->id,
                'quotation_id' => $locked->id,
                'channel' => 'b2b',
                'warehouse_id' => $warehouseId,
                'guest_email' => $company->billing_email,
                'status' => OrderStatus::Placed,
                'payment_status' => PaymentStatus::Pending,
                'fulfillment_status' => FulfillmentStatus::Unfulfilled,
                'shipping_status' => ShippingStatus::Pending,
                'currency_code' => $locked->currency_code,
                'subtotal_amount_minor' => $total,
                'shipping_amount_minor' => (int) ($data['shipping_amount_minor'] ?? 0),
                'discount_amount_minor' => 0,
                'tax_amount_minor' => 0,
                'total_amount_minor' => $total + (int) ($data['shipping_amount_minor'] ?? 0),
                'shipping_address_snapshot' => $address,
                'billing_address_snapshot' => $address,
                'shipping_method_code' => $data['shipping_method_code'] ?? 'corporate',
                'payment_method_code' => $data['payment_method_code'] ?? 'corporate_credit',
                'customer_note' => $locked->rfq?->buyer_po_reference
                    ? 'Buyer PO ref: '.$locked->rfq->buyer_po_reference
                    : null,
                'placed_at' => now(),
            ]);

            $ttl = now()->addDays(max(1, (int) ($company->payment_terms_days ?: 30)));

            foreach ($locked->lines as $line) {
                if (! $line->product_variant_id) {
                    continue;
                }
                $reservation = $this->reservations->reserve([
                    'warehouse_id' => $warehouseId,
                    'product_variant_id' => $line->product_variant_id,
                    'quantity' => (int) $line->quantity,
                    'owner_type' => 'order',
                    'owner_id' => $order->id,
                    'idempotency_key' => 'b2b-order-'.$order->id.'-variant-'.$line->product_variant_id,
                    'expires_at' => $ttl,
                ], $actor);

                OrderItem::query()->create([
                    'order_id' => $order->id,
                    'product_variant_id' => $line->product_variant_id,
                    'inventory_reservation_id' => $reservation->id,
                    'sku' => $line->variant?->sku ?? 'UNKNOWN',
                    'name_snapshot' => $line->description ?? $line->variant?->name ?? 'Line',
                    'quantity' => (int) $line->quantity,
                    'unit_price_amount_minor' => (int) $line->unit_price_amount_minor,
                    'line_total_amount_minor' => (int) $line->line_total_amount_minor,
                    'currency_code' => $locked->currency_code,
                ]);
            }

            PaymentAttempt::query()->create([
                'attempt_ref' => 'PAY-B2B-'.strtoupper(Str::random(10)),
                'idempotency_key' => 'pay-b2b-'.$order->idempotency_key,
                'order_id' => $order->id,
                'provider' => 'corporate_credit',
                'method_code' => 'corporate_credit',
                'status' => 'initiated',
                'currency_code' => $order->currency_code,
                'amount_minor' => (int) $order->total_amount_minor,
                'is_sandbox' => false,
                'provider_payload' => [
                    'note' => 'Corporate receivable — payment confirmed via Finance settlement, not frontend.',
                    'quotation_id' => $locked->id,
                ],
                'attempted_at' => now(),
            ]);

            $invoice = $this->issueInvoice($order, $locked, $company);

            $locked->converted_order_id = $order->id;
            $locked->save();

            $this->timeline->record($order, 'status', null, OrderStatus::Placed->value, $actor, 'B2B quotation converted');
            $this->timeline->record($order, 'payment_status', null, PaymentStatus::Pending->value, $actor, 'Corporate credit / receivable');

            $this->audit->record('b2b.quotation.converted', $locked, null, [
                'order_id' => $order->id,
                'invoice_id' => $invoice->id,
                'receivable_ref' => $invoice->receivable_ref,
            ], $actor);

            return $order->fresh(['items', 'company', 'quotation']);
        });
    }

    private function issueInvoice(Order $order, Quotation $quotation, Company $company): Invoice
    {
        $invoice = Invoice::query()->create([
            'invoice_number' => 'INV-'.now()->format('Ymd').'-'.strtoupper(Str::random(6)),
            'order_id' => $order->id,
            'quotation_id' => $quotation->id,
            'company_id' => $company->id,
            'user_id' => $order->user_id,
            'status' => 'issued',
            'currency_code' => $order->currency_code,
            'subtotal_amount_minor' => $order->subtotal_amount_minor,
            'tax_amount_minor' => $order->tax_amount_minor,
            'total_amount_minor' => $order->total_amount_minor,
            'issue_date' => now()->toDateString(),
            'due_date' => now()->addDays((int) $company->payment_terms_days)->toDateString(),
            'receivable_ref' => 'AR-'.strtoupper(Str::random(10)),
        ]);

        foreach ($order->items as $item) {
            InvoiceLine::query()->create([
                'invoice_id' => $invoice->id,
                'description' => $item->name_snapshot,
                'quantity' => $item->quantity,
                'unit_amount_minor' => $item->unit_price_amount_minor,
                'line_total_amount_minor' => $item->line_total_amount_minor,
            ]);
        }

        Receivable::query()->create([
            'invoice_id' => $invoice->id,
            'status' => 'open',
            'balance_amount_minor' => $invoice->total_amount_minor,
            'currency_code' => $invoice->currency_code,
        ]);

        return $invoice;
    }
}
