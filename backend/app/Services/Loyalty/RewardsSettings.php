<?php

namespace App\Services\Loyalty;

use App\Models\Setting;

/**
 * Resolve loyalty/referral rules from settings with config defaults.
 * Never trusts client-submitted balances or discount amounts.
 */
class RewardsSettings
{
    /**
     * @return array{
     *   loyalty_enabled: bool,
     *   points_per_100_minor: int,
     *   max_redeem_percent_bps: int,
     *   min_redeem_points: int,
     *   points_expire_days: int,
     *   referral_reward_points: int,
     *   referral_min_order_minor: int
     * }
     */
    public function all(): array
    {
        $base = config('shopmind.commerce.rewards', []);
        $stored = Setting::query()->where('group', 'rewards')->pluck('value', 'key')->all();

        return [
            'loyalty_enabled' => $this->bool($stored['loyalty_enabled'] ?? $base['loyalty_enabled'] ?? true),
            'points_per_100_minor' => (int) ($stored['points_per_100_minor'] ?? $base['points_per_100_minor'] ?? 1),
            'max_redeem_percent_bps' => (int) ($stored['max_redeem_percent_bps'] ?? $base['max_redeem_percent_bps'] ?? 5000),
            'min_redeem_points' => (int) ($stored['min_redeem_points'] ?? $base['min_redeem_points'] ?? 100),
            'points_expire_days' => (int) ($stored['points_expire_days'] ?? $base['points_expire_days'] ?? 365),
            'referral_reward_points' => (int) ($stored['referral_reward_points'] ?? $base['referral_reward_points'] ?? 100),
            'referral_min_order_minor' => (int) ($stored['referral_min_order_minor'] ?? $base['referral_min_order_minor'] ?? 100000),
        ];
    }

    public function get(string $key, mixed $default = null): mixed
    {
        return $this->all()[$key] ?? $default;
    }

    private function bool(mixed $value): bool
    {
        if (is_bool($value)) {
            return $value;
        }

        return filter_var($value, FILTER_VALIDATE_BOOLEAN);
    }
}
