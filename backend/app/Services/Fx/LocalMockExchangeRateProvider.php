<?php

namespace App\Services\Fx;

use Carbon\CarbonImmutable;

/**
 * Deterministic local rates for tests and offline display. Not live market data.
 */
class LocalMockExchangeRateProvider implements ExchangeRateProvider
{
    public function name(): string
    {
        return 'local_mock';
    }

    public function fetchRates(string $base, array $quotes): array
    {
        $base = strtoupper($base);
        $mock = config('shopmind.fx.mock_rates', []);
        $now = CarbonImmutable::now();
        $rows = [];

        foreach ($quotes as $quote) {
            $quote = strtoupper((string) $quote);
            if ($quote === $base) {
                $rate = '1';
            } elseif ($base === 'BDT' && isset($mock[$quote])) {
                $rate = (string) $mock[$quote];
            } elseif ($quote === 'BDT' && isset($mock[$base]) && (string) $mock[$base] !== '0') {
                // Inverse of BDT→quote mock when requested the other way.
                $rate = bcdiv('1', (string) $mock[$base], 12);
            } else {
                continue;
            }

            $rows[] = [
                'base' => $base,
                'quote' => $quote,
                'rate' => $rate,
                'source' => 'local_mock',
                'is_mock' => true,
                'effective_at' => $now,
                'meta' => [
                    'label' => 'Deterministic mock rate — not a live market quote',
                    'accuracy_status' => 'UNVERIFIED',
                ],
            ];
        }

        return $rows;
    }
}
