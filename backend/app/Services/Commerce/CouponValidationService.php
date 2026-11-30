<?php

namespace App\Services\Commerce;

use App\Exceptions\DomainException;
use App\Models\Coupon;

class CouponValidationService
{
    /**
     * @return array{coupon: ?Coupon, discount_amount_minor: int}
     */
    public function validateAndQuote(?string $code, int $subtotalMinor): array
    {
        if ($code === null || trim($code) === '') {
            return ['coupon' => null, 'discount_amount_minor' => 0];
        }

        $coupon = Coupon::query()->where('code', strtoupper(trim($code)))->first();
        if (! $coupon || ! $coupon->isCurrentlyValid()) {
            throw new DomainException('Coupon is invalid or expired.', 422, 'invalid_coupon');
        }

        if ($coupon->min_subtotal_amount_minor !== null && $subtotalMinor < $coupon->min_subtotal_amount_minor) {
            throw new DomainException('Cart subtotal does not meet coupon minimum.', 422, 'coupon_min_subtotal');
        }

        $discount = match ($coupon->discount_type) {
            'fixed_off' => min($subtotalMinor, (int) $coupon->discount_value),
            'percent_off' => (int) floor($subtotalMinor * ((int) $coupon->discount_value) / 100),
            default => throw new DomainException('Unsupported coupon type.', 422, 'invalid_coupon'),
        };

        if ($coupon->max_discount_amount_minor !== null) {
            $discount = min($discount, (int) $coupon->max_discount_amount_minor);
        }

        return [
            'coupon' => $coupon,
            'discount_amount_minor' => max(0, $discount),
        ];
    }
}
