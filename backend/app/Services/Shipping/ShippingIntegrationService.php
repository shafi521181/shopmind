<?php

namespace App\Services\Shipping;

use App\Exceptions\DomainException;
use App\Models\Order;
use App\Models\Shipment;
use App\Models\TrackingEvent;
use App\Models\User;
use App\Services\Commerce\FulfillmentService;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class ShippingIntegrationService
{
    public function __construct(
        private readonly ShippingProviderManager $providers,
        private readonly FulfillmentService $fulfillment,
    ) {}

    /**
     * @param  array{division: string, district?: string}  $address
     */
    public function serviceable(array $address, ?string $providerCode = null): bool
    {
        return $this->providers->driver($providerCode)->isServiceable($address);
    }

    /**
     * @param  array{division: string, district?: string}  $address
     * @return list<array{code: string, label: string, amount_minor: int}>
     */
    public function rates(array $address, int $subtotalMinor = 0, ?string $providerCode = null): array
    {
        return $this->providers->driver($providerCode)->rates($address, $subtotalMinor);
    }

    /**
     * Register shipment with shipping provider after pack (does not invent live tracking).
     *
     * @param  array<string, mixed>  $options
     */
    public function registerWithProvider(Shipment $shipment, ?string $providerCode = null, ?User $actor = null, array $options = []): Shipment
    {
        if (filled($shipment->provider_shipment_id)) {
            throw new DomainException(
                'This shipment is already registered with a courier consignment.',
                422,
                'duplicate_courier_booking',
            );
        }

        $provider = $this->providers->driver($providerCode);
        $order = $shipment->order ?? Order::query()->findOrFail($shipment->order_id);

        $result = $provider->createShipment($order, $shipment, $options);

        $shipment->forceFill([
            'shipping_provider' => $provider->code(),
            'provider_shipment_id' => $result['provider_shipment_id'],
            'carrier_code' => $shipment->carrier_code ?: $provider->code(),
            'tracking_number' => $result['tracking_number'],
            'tracking_url' => $result['tracking_url'],
            'is_sandbox' => $provider->isSandbox(),
            'provider_meta' => $result['meta'],
        ])->save();

        TrackingEvent::query()->create([
            'shipment_id' => $shipment->id,
            'status_code' => 'registered',
            'description' => $provider->isSandbox()
                ? '[SANDBOX/FICTIONAL] Shipment registered with sandbox courier'
                : 'Shipment registered with provider',
            'location' => null,
            'occurred_at' => now(),
        ]);

        return $shipment->fresh(['trackingEvents', 'packages', 'items']);
    }

    /**
     * Pull tracking from provider. Sandbox returns clearly fictional events.
     * Live providers only when configured — never invent courier tracking.
     * Does not mutate order totals, inventory, or COD collections.
     */
    public function syncTracking(Shipment $shipment, ?string $providerCode = null): Shipment
    {
        $code = $providerCode ?? $shipment->shipping_provider;
        if (! filled($code)) {
            throw new DomainException('Shipment has no shipping provider to sync.', 422, 'shipping_provider_missing');
        }

        $provider = $this->providers->driver((string) $code);
        $events = $provider->fetchTracking($shipment);

        return DB::transaction(function () use ($shipment, $events, $provider) {
            $meta = is_array($shipment->provider_meta) ? $shipment->provider_meta : [];
            $lastApplied = (string) ($meta['last_applied_status_code'] ?? '');
            $added = 0;

            foreach ($events as $event) {
                $statusCode = (string) ($event['status_code'] ?? '');
                $description = (string) ($event['description'] ?? '');
                if ($statusCode === '' && $description === '') {
                    continue;
                }

                $exists = TrackingEvent::query()
                    ->where('shipment_id', $shipment->id)
                    ->where('status_code', $statusCode)
                    ->where('description', $description)
                    ->exists();
                if ($exists) {
                    continue;
                }

                // Skip no-op repeats of the same mapped status already applied as the latest.
                if ($statusCode !== '' && $statusCode === $lastApplied) {
                    $latest = TrackingEvent::query()
                        ->where('shipment_id', $shipment->id)
                        ->orderByDesc('id')
                        ->value('status_code');
                    if ($latest === $statusCode) {
                        continue;
                    }
                }

                TrackingEvent::query()->create([
                    'shipment_id' => $shipment->id,
                    'status_code' => $statusCode !== '' ? $statusCode : 'update',
                    'description' => $description !== '' ? $description : $statusCode,
                    'location' => $event['location'] ?? null,
                    'occurred_at' => Carbon::parse($event['occurred_at'] ?? now()->toIso8601String()),
                ]);
                $added++;
                if ($statusCode !== '') {
                    $lastApplied = $statusCode;
                }
            }

            $meta['last_tracking_sync_at'] = now()->toIso8601String();
            $meta['tracking_is_fictional'] = $provider->isSandbox();
            $meta['last_applied_status_code'] = $lastApplied !== '' ? $lastApplied : ($meta['last_applied_status_code'] ?? null);
            $meta['last_sync_events_added'] = $added;
            unset($meta['last_sync_error'], $meta['last_sync_error_at']);
            $shipment->provider_meta = $meta;
            $shipment->save();

            return $shipment->fresh('trackingEvents');
        });
    }

    public function recordDeliveryException(Shipment $shipment, string $code, ?string $note = null, ?User $actor = null): Shipment
    {
        return $this->fulfillment->recordException($shipment, $code, $note, $actor);
    }

    public function assertServiceableForOrder(Order $order, ?string $providerCode = null): void
    {
        $address = $order->shipping_address_snapshot ?? [];
        if (! $this->serviceable($address, $providerCode)) {
            throw new DomainException('Address is not serviceable for shipping.', 422, 'not_serviceable');
        }
    }
}
