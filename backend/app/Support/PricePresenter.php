<?php

namespace App\Support;

/**
 * Public price display contract — base catalog prices only.
 * Promotions never overwrite these values at the catalog layer.
 */
final class PricePresenter
{
    /**
     * @return array{
     *     amount_minor: int,
     *     currency_code: string,
     *     formatted: string,
     *     compare_at_amount_minor: int|null,
     *     compare_at_formatted: string|null
     * }
     */
    public static function present(int $amountMinor, string $currencyCode = 'BDT', ?int $compareAtMinor = null): array
    {
        return [
            'amount_minor' => $amountMinor,
            'currency_code' => strtoupper($currencyCode),
            'formatted' => Money::toMajor($amountMinor),
            'compare_at_amount_minor' => $compareAtMinor,
            'compare_at_formatted' => $compareAtMinor !== null ? Money::toMajor($compareAtMinor) : null,
        ];
    }
}
