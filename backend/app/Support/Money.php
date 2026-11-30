<?php

namespace App\Support;

/**
 * Canonical money helpers — store BIGINT minor units + ISO currency.
 * BDT: 1 BDT = 100 minor units (paisa).
 */
final class Money
{
    public static function toMinor(string|float|int $major, int $fractionDigits = 2): int
    {
        $scaled = (float) $major * (10 ** $fractionDigits);

        return (int) round($scaled);
    }

    public static function toMajor(int $minor, int $fractionDigits = 2): string
    {
        $divisor = 10 ** $fractionDigits;

        return number_format($minor / $divisor, $fractionDigits, '.', '');
    }
}
