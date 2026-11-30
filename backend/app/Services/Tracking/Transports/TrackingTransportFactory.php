<?php

namespace App\Services\Tracking\Transports;

/**
 * Resolves mock (default) vs live transport. Live requires explicit config authorization.
 */
class TrackingTransportFactory
{
    public function __construct(
        private readonly MockTrackingTransport $mock,
        private readonly LiveTrackingTransport $live,
    ) {}

    public function make(): TrackingTransport
    {
        $wantsLive = (string) config('shopmind.tracking.transport', 'mock') === 'live';
        $authorized = (bool) config('shopmind.tracking.live_calls_authorized', false);

        if ($wantsLive && $authorized) {
            return $this->live;
        }

        return $this->mock;
    }

    public function mode(): string
    {
        $transport = (string) config('shopmind.tracking.transport', 'mock');
        $authorized = (bool) config('shopmind.tracking.live_calls_authorized', false);

        if ($transport === 'live' && $authorized) {
            return 'live';
        }
        if ($transport === 'live' && ! $authorized) {
            return 'mock_fallback_unauthorized';
        }

        return 'mock';
    }
}
