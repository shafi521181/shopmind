<?php

namespace App\Http\Controllers\Api\V1\Commerce;

use App\Exceptions\DomainException;
use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GuestOrderTrackController extends Controller
{
    public function verify(Request $request): JsonResponse
    {
        $data = $request->validate([
            'order_number' => ['required', 'string', 'max:64'],
            'access_token' => ['nullable', 'string', 'max:128'],
            'phone' => ['nullable', 'string', 'max:32'],
        ]);

        $order = Order::query()->where('order_number', $data['order_number'])->first();
        if (! $this->authorized($order, $data['access_token'] ?? null, $data['phone'] ?? null)) {
            throw new DomainException('Order could not be verified.', 404, 'not_found');
        }

        $order->load(['items', 'statusHistories', 'shipments.trackingEvents']);

        return ApiResponse::data([
            'order_number' => $order->order_number,
            'status' => $order->status instanceof \BackedEnum ? $order->status->value : $order->status,
            'payment_status' => $order->payment_status instanceof \BackedEnum ? $order->payment_status->value : $order->payment_status,
            'fulfillment_status' => $order->fulfillment_status instanceof \BackedEnum ? $order->fulfillment_status->value : $order->fulfillment_status,
            'shipping_status' => $order->shipping_status instanceof \BackedEnum ? $order->shipping_status->value : $order->shipping_status,
            'payment_method_code' => $order->payment_method_code,
            'currency_code' => $order->currency_code,
            'placed_at' => optional($order->placed_at)?->toIso8601String(),
            'totals' => [
                'subtotal_amount_minor' => $order->subtotal_amount_minor,
                'discount_amount_minor' => $order->discount_amount_minor,
                'shipping_amount_minor' => $order->shipping_amount_minor,
                'tax_amount_minor' => $order->tax_amount_minor,
                'total_amount_minor' => $order->total_amount_minor,
            ],
            'items' => $order->items->map(fn ($item) => [
                'sku' => $item->sku,
                'name' => $item->name_snapshot,
                'quantity' => $item->quantity,
            ])->values(),
            'timeline' => $order->statusHistories->map(fn ($history) => [
                'field' => $history->field,
                'to' => $history->to_value,
                'note' => $history->note,
                'changed_at' => optional($history->changed_at)?->toIso8601String(),
            ])->values(),
            'shipments' => $order->shipments->map(function ($shipment) {
                return [
                    'status' => $shipment->status,
                    'carrier_code' => $shipment->carrier_code,
                    'tracking_number' => $shipment->tracking_number,
                    'tracking_url' => $shipment->tracking_url,
                    'shipped_at' => optional($shipment->shipped_at)?->toIso8601String(),
                    'delivered_at' => optional($shipment->delivered_at)?->toIso8601String(),
                    'events' => $shipment->relationLoaded('trackingEvents')
                        ? $shipment->trackingEvents->map(fn ($event) => [
                            'status_code' => $event->status_code,
                            'description' => $event->description,
                            'location' => $event->location,
                            'occurred_at' => optional($event->occurred_at)?->toIso8601String(),
                        ])->values()
                        : [],
                ];
            })->values(),
        ]);
    }

    /**
     * @param  array<string, mixed>  $unused
     */
    private function authorized(?Order $order, ?string $token, ?string $phone): bool
    {
        if (! $order || $order->user_id !== null) {
            return false;
        }

        $token = trim((string) $token);
        if ($token !== '' && is_string($order->guest_access_token_hash) && $order->guest_access_token_hash !== '') {
            $expires = $order->guest_access_token_expires_at;
            $fresh = $expires === null || $expires->isFuture();
            $digest = hash('sha256', $token);
            if ($fresh && strlen($digest) === strlen($order->guest_access_token_hash) && hash_equals($order->guest_access_token_hash, $digest)) {
                return true;
            }
        }

        $left = $this->digits($phone);
        $right = $this->digits((string) ($order->shipping_address_snapshot['phone'] ?? ''));

        return strlen($left) >= 8
            && strlen($left) === strlen($right)
            && hash_equals($right, $left);
    }

    private function digits(?string $value): string
    {
        return preg_replace('/\D+/', '', (string) $value) ?? '';
    }
}
