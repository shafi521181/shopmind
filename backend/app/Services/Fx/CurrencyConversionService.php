<?php

namespace App\Services\Fx;

use App\Models\ExchangeRate;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Log;
use InvalidArgumentException;

class CurrencyConversionService
{
    public function __construct(
        private readonly LocalMockExchangeRateProvider $mock,
        private readonly LiveExchangeRateProvider $live,
    ) {}

    public function settlementCurrency(): string
    {
        return strtoupper((string) config('shopmind.fx.settlement_currency', 'BDT'));
    }

    /**
     * @return list<string>
     */
    public function displayCurrencies(): array
    {
        $list = config('shopmind.fx.display_currencies', ['BDT']);
        $allowed = [];
        foreach ($list as $code) {
            $code = strtoupper((string) $code);
            if (preg_match('/^[A-Z]{3}$/', $code)) {
                $allowed[] = $code;
            }
        }

        if (! in_array($this->settlementCurrency(), $allowed, true)) {
            array_unshift($allowed, $this->settlementCurrency());
        }

        return array_values(array_unique($allowed));
    }

    public function isSupported(string $currency): bool
    {
        return in_array(strtoupper($currency), $this->displayCurrencies(), true);
    }

    public function fractionDigits(string $currency): int
    {
        $map = config('shopmind.fx.fraction_digits', []);
        $code = strtoupper($currency);

        return (int) ($map[$code] ?? 2);
    }

    public function provider(): ExchangeRateProvider
    {
        return config('shopmind.fx.provider', 'local_mock') === 'live'
            ? $this->live
            : $this->mock;
    }

    /**
     * Sync rates from the configured provider into exchange_rates.
     *
     * @return list<ExchangeRate>
     */
    public function refreshRates(): array
    {
        $base = $this->settlementCurrency();
        $quotes = $this->displayCurrencies();
        $provider = $this->provider();
        $ttl = max(60, (int) config('shopmind.fx.rate_ttl_seconds', 86_400));
        $now = CarbonImmutable::now();
        $rows = $provider->fetchRates($base, $quotes);
        $saved = [];

        foreach ($rows as $row) {
            $saved[] = ExchangeRate::query()->updateOrCreate(
                [
                    'base_currency' => $row['base'],
                    'quote_currency' => $row['quote'],
                ],
                [
                    'rate' => $row['rate'],
                    'source' => $row['source'],
                    'effective_at' => $row['effective_at'],
                    'fetched_at' => $now,
                    'expires_at' => $now->addSeconds($ttl),
                    'is_mock' => $row['is_mock'],
                    'meta' => $row['meta'],
                ],
            );
        }

        return $saved;
    }

    /**
     * Ensure at least mock BDT identity + configured quotes exist.
     */
    public function ensureRates(): void
    {
        $missing = false;
        foreach ($this->displayCurrencies() as $quote) {
            $row = ExchangeRate::query()
                ->where('base_currency', $this->settlementCurrency())
                ->where('quote_currency', $quote)
                ->first();
            if ($row === null || ! $row->isFresh()) {
                $missing = true;
                break;
            }
        }

        if ($missing) {
            try {
                // Prefer mock for auto-heal so missing/stale never triggers live HTTP.
                $this->syncFromProvider($this->mock);
            } catch (\Throwable $e) {
                Log::warning('fx.ensure_rates_failed', ['message' => $e->getMessage()]);
            }
        }
    }

    /**
     * @return list<ExchangeRate>
     */
    public function syncFromProvider(ExchangeRateProvider $provider): array
    {
        $base = $this->settlementCurrency();
        $quotes = $this->displayCurrencies();
        $ttl = max(60, (int) config('shopmind.fx.rate_ttl_seconds', 86_400));
        $now = CarbonImmutable::now();
        $saved = [];

        foreach ($provider->fetchRates($base, $quotes) as $row) {
            $saved[] = ExchangeRate::query()->updateOrCreate(
                [
                    'base_currency' => $row['base'],
                    'quote_currency' => $row['quote'],
                ],
                [
                    'rate' => $row['rate'],
                    'source' => $row['source'],
                    'effective_at' => $row['effective_at'],
                    'fetched_at' => $now,
                    'expires_at' => $now->addSeconds($ttl),
                    'is_mock' => $row['is_mock'],
                    'meta' => $row['meta'],
                ],
            );
        }

        return $saved;
    }

    public function resolveRate(string $base, string $quote): ?ExchangeRate
    {
        $base = strtoupper($base);
        $quote = strtoupper($quote);

        if ($base === $quote) {
            return null; // identity — caller handles 1:1
        }

        $row = ExchangeRate::query()
            ->where('base_currency', $base)
            ->where('quote_currency', $quote)
            ->first();

        if ($row && $row->isFresh()) {
            return $row;
        }

        return null;
    }

    /**
     * Convert minor units with BCMath half-up rounding. Falls back to source amount
     * when rate missing/stale (safe display fallback — caller should keep settlement currency).
     *
     * @return array{
     *   amount_minor: int,
     *   currency: string,
     *   converted: bool,
     *   fallback: bool,
     *   rate: ?string,
     *   rate_source: ?string,
     *   effective_at: ?string,
     *   expires_at: ?string,
     *   estimated: bool
     * }
     */
    public function convertMinor(int $amountMinor, string $from, string $to): array
    {
        $from = strtoupper($from);
        $to = strtoupper($to);

        if (! $this->isSupported($to)) {
            throw new InvalidArgumentException("Unsupported display currency: {$to}");
        }

        if ($from !== $this->settlementCurrency()) {
            // FX-1 only converts from settlement BDT for display. Never invent cross rates.
            return $this->identityResult($amountMinor, $from, fallback: true);
        }

        if ($from === $to) {
            return $this->identityResult($amountMinor, $from, fallback: false);
        }

        $this->ensureRates();
        $row = $this->resolveRate($from, $to);
        if ($row === null) {
            return $this->identityResult($amountMinor, $from, fallback: true);
        }

        $fromDigits = $this->fractionDigits($from);
        $toDigits = $this->fractionDigits($to);
        $scaleAdjust = $toDigits - $fromDigits;
        $rate = $this->normalizeRateString((string) $row->rate);

        $product = bcmul((string) $amountMinor, $rate, 16);
        if ($scaleAdjust !== 0) {
            $factor = bcpow('10', (string) $scaleAdjust, 0);
            $product = bcmul($product, $factor, 16);
        }

        $converted = $this->bcRoundHalfUpToInt($product);

        return [
            'amount_minor' => $converted,
            'currency' => $to,
            'converted' => true,
            'fallback' => false,
            'rate' => $rate,
            'rate_source' => $row->source,
            'effective_at' => optional($row->effective_at)?->toIso8601String(),
            'expires_at' => optional($row->expires_at)?->toIso8601String(),
            'estimated' => true,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function publicCatalog(): array
    {
        $this->ensureRates();
        $base = $this->settlementCurrency();
        $rates = [];

        foreach ($this->displayCurrencies() as $quote) {
            if ($quote === $base) {
                $rates[] = [
                    'base_currency' => $base,
                    'quote_currency' => $quote,
                    'rate' => '1',
                    'source' => 'identity',
                    'is_mock' => false,
                    'fresh' => true,
                    'effective_at' => now()->toIso8601String(),
                    'expires_at' => null,
                    'fraction_digits' => $this->fractionDigits($quote),
                ];
                continue;
            }

            $row = ExchangeRate::query()
                ->where('base_currency', $base)
                ->where('quote_currency', $quote)
                ->first();

            $fresh = $row?->isFresh() ?? false;
            $rates[] = [
                'base_currency' => $base,
                'quote_currency' => $quote,
                'rate' => $fresh ? $this->normalizeRateString((string) $row->rate) : null,
                'source' => $row?->source,
                'is_mock' => (bool) ($row?->is_mock ?? true),
                'fresh' => $fresh,
                'effective_at' => optional($row?->effective_at)?->toIso8601String(),
                'expires_at' => optional($row?->expires_at)?->toIso8601String(),
                'fraction_digits' => $this->fractionDigits($quote),
                'fallback_note' => $fresh ? null : 'Stale or missing rate — display falls back to '.$base,
            ];
        }

        return [
            'enabled' => (bool) config('shopmind.fx.enabled', true),
            'settlement_currency' => $base,
            'display_currencies' => $this->displayCurrencies(),
            'display_only' => true,
            'client_rates_trusted' => false,
            'rounding' => (string) config('shopmind.fx.rounding', 'half_up'),
            'accuracy_status' => (string) config('shopmind.fx.accuracy_status', 'UNVERIFIED'),
            'provider' => $this->provider()->name(),
            'rates' => $rates,
            'note' => 'Converted prices are estimates. Checkout, payments, refunds and accounting remain in '.$base.'.',
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function adminReadiness(): array
    {
        $catalog = $this->publicCatalog();

        return [
            ...$catalog,
            'live_calls_authorized' => (bool) config('shopmind.fx.live_calls_authorized', false),
            'live_provider_wired' => false,
            'credentials_exposed' => false,
            'payment_currency_unchanged' => true,
            'settlement_locked' => $this->settlementCurrency() === 'BDT',
            'refresh_uses' => config('shopmind.fx.provider', 'local_mock') === 'live' ? 'live' : 'local_mock',
            'warning' => 'Never paste FX API keys into Admin. Live accuracy is UNVERIFIED.',
        ];
    }

    /**
     * @return array{
     *   amount_minor: int,
     *   currency: string,
     *   converted: bool,
     *   fallback: bool,
     *   rate: ?string,
     *   rate_source: ?string,
     *   effective_at: ?string,
     *   expires_at: ?string,
     *   estimated: bool
     * }
     */
    private function identityResult(int $amountMinor, string $currency, bool $fallback): array
    {
        return [
            'amount_minor' => $amountMinor,
            'currency' => strtoupper($currency),
            'converted' => false,
            'fallback' => $fallback,
            'rate' => $fallback ? null : '1',
            'rate_source' => $fallback ? null : 'identity',
            'effective_at' => null,
            'expires_at' => null,
            'estimated' => false,
        ];
    }

    private function normalizeRateString(string $rate): string
    {
        $rate = trim($rate);
        if ($rate === '' || ! is_numeric($rate) || bccomp($rate, '0', 12) <= 0) {
            throw new InvalidArgumentException('Invalid exchange rate');
        }

        return $rate;
    }

    private function bcRoundHalfUpToInt(string $value): int
    {
        // value may have a fractional part; half-up away from zero for positive money.
        if (bccomp($value, '0', 16) < 0) {
            // FX-1 amounts are non-negative; clamp negatives to 0.
            return 0;
        }

        $int = bcadd($value, '0.5', 0);

        return (int) $int;
    }
}
