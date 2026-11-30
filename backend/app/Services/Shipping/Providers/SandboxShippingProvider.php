<?php

namespace App\Services\Shipping\Providers;

use App\Models\Order;
use App\Models\Shipment;
use App\Services\Commerce\ShippingQuoteService;
use App\Services\Shipping\Contracts\ShippingProvider;
use Illuminate\Support\Str;

/**
 * Sandbox courier adapter — tracking events are fictional and labeled as such.
 */
class SandboxShippingProvider implements ShippingProvider
{
    public function __construct(
        private readonly ShippingQuoteService $quotes,
    ) {}

    public function code(): string
    {
        return 'sandbox';
    }

    public function isSandbox(): bool
    {
        return true;
    }

    public function isServiceable(array $address): bool
    {
        return $this->rates($address) !== [];
    }

    public function rates(array $address, int $subtotalMinor = 0): array
    {
        return $this->quotes->availableMethods($address);
    }

    public function createShipment(Order $order, Shipment $shipment, array $options = []): array
    {
        $tracking = 'SBX-'.strtoupper(Str::random(10));

        return [
            'provider_shipment_id' => 'sandbox_shp_'.Str::lower(Str::random(12)),
            'tracking_number' => $tracking,
            'tracking_url' => rtrim((string) config('shopmind.frontend_url'), '/').'/track/'.$tracking.'?mode=sandbox',
            'meta' => [
                'mode' => config('shopmind.shipping_providers.sandbox.mode_label'),
                'order_number' => $order->order_number,
                'note' => 'Fictional tracking — not a real courier consignment.',
            ],
        ];
    }

    public function fetchTracking(Shipment $shipment): array
    {
        // Explicitly fictional timeline for sandbox demos only.
        $base = $shipment->dispatched_at ?? $shipment->packed_at ?? now()->subHours(2);

        return [
            [
                'status_code' => 'picked_up',
                'description' => '[SANDBOX/FICTIONAL] Parcel picked up from warehouse',
                'location' => 'Sandbox Hub',
                'occurred_at' => $base->toIso8601String(),
                'is_fictional' => true,
            ],
            [
                'status_code' => 'in_transit',
                'description' => '[SANDBOX/FICTIONAL] In transit to destination city',
                'location' => 'Sandbox Sort Center',
                'occurred_at' => $base->copy()->addHours(4)->toIso8601String(),
                'is_fictional' => true,
            ],
        ];
    }
}
