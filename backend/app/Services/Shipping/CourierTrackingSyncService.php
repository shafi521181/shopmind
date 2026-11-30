<?php

namespace App\Services\Shipping;

use App\Exceptions\DomainException;
use App\Models\Shipment;
use Illuminate\Support\Collection;

/**
 * Bounded polling sync for live courier shipments.
 * Does not invent statuses, touch COD, or mutate inventory.
 */
class CourierTrackingSyncService
{
    public function __construct(
        private readonly ShippingIntegrationService $shipping,
    ) {}

    /**
     * @return array{synced: int, skipped: int, failed: int, errors: list<array{shipment_id: int, code: string|null, message: string}>}
     */
    public function syncDue(?int $limit = null, ?int $minIntervalMinutes = null): array
    {
        $limit = max(1, $limit ?? (int) config('shopmind.shipping_sync.batch_limit', 50));
        $minInterval = max(0, $minIntervalMinutes ?? (int) config('shopmind.shipping_sync.min_interval_minutes', 10));
        $staleDays = max(1, (int) config('shopmind.shipping_sync.stale_after_days', 45));

        $synced = 0;
        $skipped = 0;
        $failed = 0;
        $errors = [];

        foreach ($this->candidates($limit, $staleDays) as $shipment) {
            if ($this->recentlySynced($shipment, $minInterval)) {
                $skipped++;
                continue;
            }

            if (! filled($shipment->provider_shipment_id) && ! filled($shipment->tracking_number)) {
                $skipped++;
                continue;
            }

            try {
                $this->shipping->syncTracking($shipment);
                $synced++;
            } catch (DomainException $e) {
                $failed++;
                $errors[] = [
                    'shipment_id' => (int) $shipment->id,
                    'code' => $e->errorCode(),
                    'message' => $e->getMessage(),
                ];
                $this->recordFailure($shipment, $e);
            } catch (\Throwable $e) {
                $failed++;
                $errors[] = [
                    'shipment_id' => (int) $shipment->id,
                    'code' => 'shipping_sync_failed',
                    'message' => $e->getMessage(),
                ];
                $this->recordFailure($shipment, $e);
            }
        }

        return compact('synced', 'skipped', 'failed', 'errors');
    }

    /**
     * Webhook/signal entry: resolve shipment then pull authoritative status from provider APIs.
     */
    public function syncByProviderShipmentId(string $provider, string $providerShipmentId): Shipment
    {
        $shipment = Shipment::query()
            ->where('shipping_provider', $provider)
            ->where('provider_shipment_id', $providerShipmentId)
            ->first();

        if (! $shipment) {
            throw new DomainException('No shipment matches that courier consignment.', 404, 'shipment_not_found');
        }

        return $this->shipping->syncTracking($shipment, $provider);
    }

    /**
     * @return Collection<int, Shipment>
     */
    private function candidates(int $limit, int $staleDays): Collection
    {
        $terminal = ['delivered', 'cancelled', 'returned', 'failed'];

        return Shipment::query()
            ->whereIn('shipping_provider', ['pathao', 'steadfast'])
            ->whereNotNull('provider_shipment_id')
            ->where('provider_shipment_id', '!=', '')
            ->where(function ($query) use ($terminal): void {
                $query->whereNull('status')->orWhereNotIn('status', $terminal);
            })
            ->where('updated_at', '>=', now()->subDays($staleDays))
            ->orderBy('id')
            ->limit($limit)
            ->get();
    }

    private function recentlySynced(Shipment $shipment, int $minIntervalMinutes): bool
    {
        if ($minIntervalMinutes < 1) {
            return false;
        }

        $last = $shipment->provider_meta['last_tracking_sync_at'] ?? null;
        if (! is_string($last) || $last === '') {
            return false;
        }

        try {
            return \Carbon\Carbon::parse($last)->greaterThan(now()->subMinutes($minIntervalMinutes));
        } catch (\Throwable) {
            return false;
        }
    }

    private function recordFailure(Shipment $shipment, \Throwable $e): void
    {
        $meta = is_array($shipment->provider_meta) ? $shipment->provider_meta : [];
        $meta['last_sync_error_at'] = now()->toIso8601String();
        $meta['last_sync_error'] = [
            'code' => $e instanceof DomainException ? $e->errorCode() : 'shipping_sync_failed',
            'message' => $e->getMessage(),
        ];
        $meta['sync_failure_count'] = (int) ($meta['sync_failure_count'] ?? 0) + 1;
        $shipment->provider_meta = $meta;
        $shipment->save();
    }
}
