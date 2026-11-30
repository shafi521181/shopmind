<?php

namespace App\Services\Tracking;

use App\Models\CheckoutSession;
use App\Models\Order;
use App\Models\TrackingDeliveryLog;

/**
 * Emits purchase once per eligible transaction with shared Meta/GA4 event_id.
 */
class PurchaseTrackingService
{
    public function __construct(
        private readonly TrackingPayloadBuilder $builder,
        private readonly TrackingConsentGate $consent,
        private readonly TrackingDispatcher $dispatcher,
        private readonly TrackingSettingsService $settings,
    ) {}

    /**
     * @param  'cod_confirmed'|'payment_captured'  $trigger
     * @return list<TrackingDeliveryLog>
     */
    public function emitIfEligible(Order $order, string $trigger): array
    {
        if (! $this->isEligible($order, $trigger)) {
            return [];
        }

        $order->loadMissing(['items', 'user']);
        $snapshot = $this->consentSnapshotFor($order);
        $eventId = $this->builder->purchaseEventId($order);
        $commerce = $this->builder->commerceItemsFromOrder($order);
        $logs = [];

        $analyticsOk = $this->consent->allowsAnalytics($order->user, $snapshot);
        $adsOk = $this->consent->allowsAdvertising($order->user, $snapshot);

        if ($this->settings->channelEnabled('ga4')) {
            $logs[] = $this->dispatcher->dispatch(
                'ga4',
                'purchase',
                $eventId,
                $this->builder->ga4Purchase($order, $eventId, $commerce),
                $order,
                $analyticsOk ? null : 'consent_analytics_required',
            );
        }

        if ($this->settings->channelEnabled('meta')) {
            $logs[] = $this->dispatcher->dispatch(
                'meta_capi',
                'Purchase',
                $eventId,
                $this->builder->metaPurchase($order, $eventId, $commerce),
                $order,
                $adsOk ? null : 'consent_advertising_required',
            );
        }

        return $logs;
    }

    public function isEligible(Order $order, string $trigger): bool
    {
        $method = (string) $order->payment_method_code;

        if ($trigger === 'cod_confirmed') {
            return $method === 'cod'
                && (string) config('shopmind.tracking.cod_purchase_on', 'order_confirmed') === 'order_confirmed';
        }

        if ($trigger === 'payment_captured') {
            if ($method === 'cod') {
                // COD already emitted at confirmation; capture/collection must not double-fire.
                return false;
            }

            return $order->payment_status?->value === 'paid'
                && (string) config('shopmind.tracking.online_purchase_on', 'payment_captured') === 'payment_captured';
        }

        return false;
    }

    /**
     * @return array{analytics?: bool, advertising?: bool}
     */
    private function consentSnapshotFor(Order $order): array
    {
        $session = CheckoutSession::query()->where('order_id', $order->id)->latest('id')->first();
        $snap = is_array($session?->snapshot) ? $session->snapshot : [];
        $tracking = is_array($snap['tracking_consent'] ?? null) ? $snap['tracking_consent'] : [];

        return [
            'analytics' => (bool) ($tracking['analytics'] ?? false),
            'advertising' => (bool) ($tracking['advertising'] ?? false),
        ];
    }
}
