<?php

namespace App\Services\Fx;

/**
 * @phpstan-type RateRow array{
 *   base: string,
 *   quote: string,
 *   rate: string,
 *   source: string,
 *   is_mock: bool,
 *   effective_at: \DateTimeInterface,
 *   meta: array<string, mixed>
 * }
 */
interface ExchangeRateProvider
{
    public function name(): string;

    /**
     * @param  list<string>  $quotes
     * @return list<RateRow>
     */
    public function fetchRates(string $base, array $quotes): array;
}
