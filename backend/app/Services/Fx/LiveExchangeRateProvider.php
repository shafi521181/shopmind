<?php

namespace App\Services\Fx;

use RuntimeException;

/**
 * Stub for future authorized live FX. Refuses outbound calls by default.
 */
class LiveExchangeRateProvider implements ExchangeRateProvider
{
    public function name(): string
    {
        return 'live';
    }

    public function fetchRates(string $base, array $quotes): array
    {
        if (! config('shopmind.fx.live_calls_authorized', false)) {
            throw new RuntimeException(
                'Live FX calls are not authorized. Use local_mock rates. Accuracy remains UNVERIFIED.'
            );
        }

        throw new RuntimeException(
            'No live FX vendor adapter is wired. Configure a provider after CRED-0 vendor selection.'
        );
    }
}
