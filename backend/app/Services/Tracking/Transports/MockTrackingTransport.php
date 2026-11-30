<?php

namespace App\Services\Tracking\Transports;

/**
 * Default TRACK-1 transport — never calls GA4 or Meta.
 */
class MockTrackingTransport implements TrackingTransport
{
    public function sendGa4(array $payload): array
    {
        return [
            'ok' => true,
            'mode' => 'mock',
            'response' => [
                'accepted' => true,
                'events' => count($payload['events'] ?? []),
                'note' => 'Mock GA4 Measurement Protocol — no network call.',
            ],
        ];
    }

    public function sendMetaCapi(array $payload): array
    {
        return [
            'ok' => true,
            'mode' => 'mock',
            'response' => [
                'events_received' => count($payload['data'] ?? []),
                'fbtrace_id' => 'mock-'.substr(hash('sha256', json_encode($payload) ?: 'x'), 0, 12),
                'note' => 'Mock Meta CAPI — no network call.',
            ],
        ];
    }
}
