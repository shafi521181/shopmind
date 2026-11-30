<?php

namespace App\Support;

use Carbon\Carbon;
use Carbon\CarbonInterface;

/**
 * Bangladesh timezone helpers for finance/analytics date windows.
 */
final class FinanceDate
{
    public static function timezone(): string
    {
        return (string) config('shopmind.finance.timezone', 'Asia/Dhaka');
    }

    public static function now(): CarbonInterface
    {
        return Carbon::now(self::timezone());
    }

    public static function parse(?string $value = null): CarbonInterface
    {
        return $value
            ? Carbon::parse($value, self::timezone())
            : self::now();
    }

    /**
     * Inclusive day window in Asia/Dhaka, returned as UTC Carbon bounds for DB queries.
     *
     * @return array{start: CarbonInterface, end: CarbonInterface, period_key: string, timezone: string}
     */
    public static function dayWindow(?string $from = null, ?string $to = null): array
    {
        $startLocal = self::parse($from)->startOfDay();
        $endLocal = self::parse($to ?? $from)->endOfDay();
        if ($endLocal->lt($startLocal)) {
            [$startLocal, $endLocal] = [$endLocal->copy()->startOfDay(), $startLocal->copy()->endOfDay()];
        }

        return [
            'start' => $startLocal->copy()->utc(),
            'end' => $endLocal->copy()->utc(),
            'period_key' => $startLocal->format('Y-m'),
            'timezone' => self::timezone(),
        ];
    }

    public static function periodKey(?CarbonInterface $at = null): string
    {
        return ($at ?? self::now())->timezone(self::timezone())->format('Y-m');
    }

    public static function maskAccount(?string $account): ?string
    {
        if ($account === null || $account === '') {
            return null;
        }
        $digits = preg_replace('/\D+/', '', $account) ?? '';
        $keep = (int) config('shopmind.finance.mask_account_digits', 4);
        if (strlen($digits) <= $keep) {
            return str_repeat('*', max(0, strlen($digits)));
        }

        return str_repeat('*', strlen($digits) - $keep).substr($digits, -$keep);
    }
}
