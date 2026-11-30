<?php

namespace App\Services\Tracking\Transports;

use InvalidArgumentException;

/**
 * Live GA4 MP + Meta CAPI transport. Only used when explicitly authorized.
 */
class LiveTrackingTransport implements TrackingTransport
{
    public function __construct(
        private readonly Ga4MeasurementProtocolClient $ga4,
        private readonly MetaConversionsApiClient $meta,
    ) {}

    public function sendGa4(array $payload): array
    {
        if (! $this->liveAllowed()) {
            return [
                'ok' => false,
                'mode' => 'live_blocked',
                'response' => [
                    'error' => 'live_not_authorized',
                    'note' => 'Set TRACKING_TRANSPORT=live and TRACKING_LIVE_CALLS_AUTHORIZED=true with credentials.',
                ],
            ];
        }

        try {
            $result = $this->ga4->send($payload);
        } catch (InvalidArgumentException $e) {
            return [
                'ok' => false,
                'mode' => 'live',
                'response' => ['error' => 'ga4_payload_invalid', 'message' => $e->getMessage()],
            ];
        }

        return [
            'ok' => (bool) $result['ok'],
            'mode' => 'live',
            'response' => array_merge($result['response'], [
                'attempts' => $result['attempts'],
                'accuracy_status' => 'UNVERIFIED',
            ]),
        ];
    }

    public function sendMetaCapi(array $payload): array
    {
        if (! $this->liveAllowed()) {
            return [
                'ok' => false,
                'mode' => 'live_blocked',
                'response' => [
                    'error' => 'live_not_authorized',
                    'note' => 'Set TRACKING_TRANSPORT=live and TRACKING_LIVE_CALLS_AUTHORIZED=true with credentials.',
                ],
            ];
        }

        try {
            $result = $this->meta->send($payload);
        } catch (InvalidArgumentException $e) {
            return [
                'ok' => false,
                'mode' => 'live',
                'response' => ['error' => 'meta_payload_invalid', 'message' => $e->getMessage()],
            ];
        }

        return [
            'ok' => (bool) $result['ok'],
            'mode' => 'live',
            'response' => array_merge($result['response'], [
                'attempts' => $result['attempts'],
                'accuracy_status' => 'UNVERIFIED',
            ]),
        ];
    }

    private function liveAllowed(): bool
    {
        return (string) config('shopmind.tracking.transport', 'mock') === 'live'
            && (bool) config('shopmind.tracking.live_calls_authorized', false);
    }
}
