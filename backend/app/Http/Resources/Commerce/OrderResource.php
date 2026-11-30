<?php

namespace App\Http\Resources\Commerce;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Order */
class OrderResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'order_number' => $this->order_number,
            'channel' => $this->channel ?? 'storefront',
            'status' => $this->status instanceof \BackedEnum ? $this->status->value : $this->status,
            'payment_status' => $this->payment_status instanceof \BackedEnum ? $this->payment_status->value : $this->payment_status,
            'fulfillment_status' => $this->fulfillment_status instanceof \BackedEnum ? $this->fulfillment_status->value : $this->fulfillment_status,
            'shipping_status' => $this->shipping_status instanceof \BackedEnum ? $this->shipping_status->value : $this->shipping_status,
            'currency_code' => $this->currency_code,
            'total_amount_minor' => $this->total_amount_minor,
            'totals' => [
                'subtotal_amount_minor' => $this->subtotal_amount_minor,
                'discount_amount_minor' => $this->discount_amount_minor,
                'shipping_amount_minor' => $this->shipping_amount_minor,
                'tax_amount_minor' => $this->tax_amount_minor,
                'total_amount_minor' => $this->total_amount_minor,
            ],
            'shipping_address' => $this->shipping_address_snapshot,
            'billing_address' => $this->billing_address_snapshot,
            'shipping_method_code' => $this->shipping_method_code,
            'payment_method_code' => $this->payment_method_code,
            'coupon_code' => $this->coupon_code,
            'customer_note' => $this->customer_note,
            'cancellation_reason' => $this->cancellation_reason,
            'guest_email' => $this->guest_email,
            'guest_access_token' => $this->when(
                is_string($this->resource->issuedGuestAccessToken) && $this->resource->issuedGuestAccessToken !== '',
                fn () => $this->resource->issuedGuestAccessToken,
            ),
            'customer' => $this->whenLoaded('user', fn () => $this->user ? [
                'id' => $this->user->id,
                'name' => $this->user->name,
                'email' => $this->user->email,
            ] : null),
            'warehouse' => $this->whenLoaded('warehouse', fn () => $this->warehouse ? [
                'id' => $this->warehouse->id,
                'code' => $this->warehouse->code,
                'name' => $this->warehouse->name,
            ] : null),
            'placed_at' => optional($this->placed_at)?->toIso8601String(),
            'confirmed_at' => optional($this->confirmed_at)?->toIso8601String(),
            'confirmed_by' => $this->confirmed_by,
            'cancelled_at' => optional($this->cancelled_at)?->toIso8601String(),
            'cancellable' => $this->isCancellable(),
            'items' => $this->whenLoaded('items', fn () => $this->items->map(fn ($i) => [
                'id' => $i->id,
                'product_variant_id' => $i->product_variant_id,
                'sku' => $i->sku,
                'name' => $i->name_snapshot,
                'product_name' => $i->relationLoaded('variant') ? $i->variant?->product?->name : null,
                'variant_name' => $i->relationLoaded('variant') ? ($i->variant?->name ?: $i->name_snapshot) : $i->name_snapshot,
                'quantity' => $i->quantity,
                'quantity_allocated' => $i->quantity_allocated,
                'quantity_reserved' => $i->relationLoaded('reservation') ? $i->reservation?->quantity : null,
                'quantity_shipped' => $i->quantity_shipped,
                'quantity_cancelled' => $i->quantity_cancelled,
                'unit_price_amount_minor' => $i->unit_price_amount_minor,
                'line_total_amount_minor' => $i->line_total_amount_minor,
            ])->values()),
            'timeline' => $this->whenLoaded('statusHistories', fn () => $this->statusHistories->map(fn ($h) => [
                'field' => $h->field,
                'from' => $h->from_value,
                'to' => $h->to_value,
                'note' => $h->note,
                'changed_by' => $h->changed_by,
                'actor' => $h->relationLoaded('actor') && $h->actor ? [
                    'id' => $h->actor->id,
                    'name' => $h->actor->name,
                ] : null,
                'changed_at' => optional($h->changed_at)?->toIso8601String(),
            ])->values()),
            'payment_attempts' => $this->whenLoaded('paymentAttempts', fn () => $this->paymentAttempts->map(fn ($p) => [
                'attempt_ref' => $p->attempt_ref,
                'provider' => $p->provider,
                'method_code' => $p->method_code,
                'status' => $p->status,
                'currency_code' => $p->currency_code,
                'amount_minor' => $p->amount_minor,
                'is_sandbox' => (bool) $p->is_sandbox,
                'provider_session_id' => $p->provider_session_id,
                'provider_txn_id' => $p->provider_payload['trxID']
                    ?? $p->provider_payload['bank_tran_id']
                    ?? $p->provider_payload['provider_txn_id']
                    ?? null,
                'reconciliation_error' => $p->provider_payload['reconciliation_error'] ?? null,
                'attempted_at' => optional($p->attempted_at)?->toIso8601String(),
                'finalized_at' => optional($p->finalized_at)?->toIso8601String(),
                // Never expose raw provider secrets; payload already sanitized at write time.
                'provider_payload' => $p->provider_payload,
            ])->values()),
            'shipments' => $this->whenLoaded('shipments'),
            'allocations' => $this->whenLoaded('allocations', fn () => $this->allocations->map(fn ($a) => [
                'id' => $a->id,
                'status' => $a->status instanceof \BackedEnum ? $a->status->value : $a->status,
                'order_item_id' => $a->order_item_id,
                'quantity' => $a->quantity,
            ])->values()),
            'pick_tasks' => $this->whenLoaded('pickTasks', function () {
                $this->pickTasks->loadMissing(['lines.variant:id,name,sku', 'lines.bin:id,code', 'lines.orderItem:id,sku,name_snapshot']);

                return $this->pickTasks->map(fn ($t) => [
                    'id' => $t->id,
                    'status' => $t->status instanceof \BackedEnum ? $t->status->value : $t->status,
                    'started_at' => optional($t->started_at)?->toIso8601String(),
                    'completed_at' => optional($t->completed_at)?->toIso8601String(),
                    'lines' => $t->lines->map(fn ($l) => [
                        'id' => $l->id,
                        'order_item_id' => $l->order_item_id,
                        'sku' => $l->orderItem?->sku ?? $l->variant?->sku,
                        'name' => $l->orderItem?->name_snapshot ?? $l->variant?->name,
                        'variant_name' => $l->variant?->name,
                        'bin_code' => $l->bin?->code,
                        'quantity_requested' => $l->quantity_requested,
                        'quantity_picked' => $l->quantity_picked,
                    ])->values(),
                ])->values();
            }),
            'notes' => $this->whenLoaded('notes', fn () => $this->notes->map(fn ($n) => [
                'id' => $n->id,
                'note' => $n->note,
                'author' => $n->author ? ['id' => $n->author->id, 'name' => $n->author->name] : null,
                'created_at' => optional($n->created_at)?->toIso8601String(),
            ])->values()),
            'returns' => $this->whenLoaded('returns', fn () => $this->returns->map(fn ($return) => [
                'id' => $return->id,
                'return_number' => $return->return_number,
                'status' => $return->status,
                'reason_code' => $return->reason_code,
                'requested_at' => optional($return->requested_at)?->toIso8601String(),
            ])->values()),
        ];
    }
}
