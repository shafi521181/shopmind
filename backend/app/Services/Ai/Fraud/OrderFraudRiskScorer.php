<?php

namespace App\Services\Ai\Fraud;

use App\Models\Order;
use App\Models\PaymentAttempt;
use App\Models\User;
use Carbon\CarbonImmutable;

/**
 * Deterministic, explainable order risk scoring for staff triage only.
 * Never uses protected attributes, client-supplied scores, or live AI.
 */
class OrderFraudRiskScorer
{
    public function rulesetVersion(): string
    {
        return (string) config('shopmind.ai.fraud.ruleset_version', 'ai-fraud-1.0');
    }

    /**
     * @return array{
     *   score: int,
     *   band: string,
     *   reasons: list<array{code: string, points: int, detail: string}>,
     *   signal_snapshot: array<string, mixed>,
     *   ruleset_version: string,
     *   source_content_hash: string
     * }
     */
    public function score(Order $order): array
    {
        $now = CarbonImmutable::parse($order->placed_at ?? now());
        $identity = $this->identityKey($order);
        $reasons = [];
        $snapshot = [
            'identity_hash' => $identity['hash'],
            'identity_type' => $identity['type'],
            'channel' => (string) ($order->channel ?? 'storefront'),
            'payment_method_code' => (string) ($order->payment_method_code ?? ''),
            'total_amount_minor' => (int) $order->total_amount_minor,
        ];

        $failed = $this->failedPayments24h($order, $identity, $now);
        $snapshot['failed_payments_24h'] = $failed;
        if ($failed > 0) {
            $points = min(
                (int) config('shopmind.ai.fraud.weights.failed_payments_cap', 30),
                $failed * (int) config('shopmind.ai.fraud.weights.failed_payment_each', 15)
            );
            $reasons[] = [
                'code' => 'failed_payments_24h',
                'points' => $points,
                'detail' => "{$failed} failed payment attempt(s) for this customer identity in the prior 24 hours.",
            ];
        }

        $velocity1h = $this->priorOrders($order, $identity, $now->subHour(), $now);
        $snapshot['orders_1h'] = $velocity1h;
        if ($velocity1h >= (int) config('shopmind.ai.fraud.thresholds.velocity_1h_high', 5)) {
            $reasons[] = [
                'code' => 'order_velocity_1h_high',
                'points' => (int) config('shopmind.ai.fraud.weights.velocity_1h_high', 35),
                'detail' => "{$velocity1h} other order(s) from this identity within 1 hour.",
            ];
        } elseif ($velocity1h >= (int) config('shopmind.ai.fraud.thresholds.velocity_1h_medium', 3)) {
            $reasons[] = [
                'code' => 'order_velocity_1h',
                'points' => (int) config('shopmind.ai.fraud.weights.velocity_1h', 20),
                'detail' => "{$velocity1h} other order(s) from this identity within 1 hour.",
            ];
        }

        $dup15 = $this->priorOrders($order, $identity, $now->subMinutes(15), $now);
        $snapshot['orders_15m'] = $dup15;
        if ($dup15 >= (int) config('shopmind.ai.fraud.thresholds.duplicate_checkout_15m', 2)) {
            $reasons[] = [
                'code' => 'duplicate_checkout_15m',
                'points' => (int) config('shopmind.ai.fraud.weights.duplicate_checkout', 25),
                'detail' => "{$dup15} other order(s) from this identity within 15 minutes (possible duplicate checkout).",
            ];
        }

        $median = $this->medianOrderTotal30d($now);
        $snapshot['store_median_30d_minor'] = $median;
        $multiplier = (float) config('shopmind.ai.fraud.thresholds.value_median_multiplier', 4.0);
        $absolute = (int) config('shopmind.ai.fraud.thresholds.value_absolute_minor', 5000000);
        $unusualFloor = max($absolute, (int) ceil(($median ?: 0) * $multiplier));
        if ((int) $order->total_amount_minor >= $unusualFloor && $unusualFloor > 0) {
            $reasons[] = [
                'code' => 'unusual_order_value',
                'points' => (int) config('shopmind.ai.fraud.weights.unusual_value', 25),
                'detail' => 'Order total is unusually high versus recent store median / absolute threshold.',
            ];
        }

        $codHigh = (int) config('shopmind.ai.fraud.thresholds.cod_high_minor', 3000000);
        if (strtolower((string) $order->payment_method_code) === 'cod'
            && (int) $order->total_amount_minor >= $codHigh
        ) {
            $reasons[] = [
                'code' => 'cod_high_value',
                'points' => (int) config('shopmind.ai.fraud.weights.cod_high_value', 15),
                'detail' => 'Cash-on-delivery order at or above the high-value COD threshold.',
            ];
        }

        if ($order->user_id) {
            $user = User::query()->find($order->user_id);
            $hours = (int) config('shopmind.ai.fraud.thresholds.new_account_hours', 24);
            $newHigh = (int) config('shopmind.ai.fraud.thresholds.new_account_high_minor', 2000000);
            if ($user && $user->created_at && $user->created_at->gte($now->subHours($hours))
                && (int) $order->total_amount_minor >= $newHigh
            ) {
                $reasons[] = [
                    'code' => 'new_account_high_value',
                    'points' => (int) config('shopmind.ai.fraud.weights.new_account_high_value', 20),
                    'detail' => 'Recently created account placing a high-value order.',
                ];
            }
        }

        $phone = $this->shippingPhone($order);
        $snapshot['has_shipping_phone'] = $phone !== null;
        if ($phone === null) {
            $reasons[] = [
                'code' => 'missing_shipping_phone',
                'points' => (int) config('shopmind.ai.fraud.weights.missing_phone', 5),
                'detail' => 'Shipping address snapshot has no phone number.',
            ];
        } else {
            $phoneReuse = $this->phoneReuseCount($order, $phone, $now->subDays(7), $now);
            $snapshot['phone_orders_7d'] = $phoneReuse;
            $phoneThreshold = (int) config('shopmind.ai.fraud.thresholds.phone_reuse_7d', 5);
            if ($phoneReuse >= $phoneThreshold) {
                $reasons[] = [
                    'code' => 'shipping_phone_reuse_7d',
                    'points' => (int) config('shopmind.ai.fraud.weights.phone_reuse', 15),
                    'detail' => "Shipping phone appears on {$phoneReuse} other recent order(s) in 7 days.",
                ];
            }
        }

        $score = min(100, array_sum(array_column($reasons, 'points')));
        $band = $this->band($score);
        $hash = hash('sha256', json_encode([
            'order_id' => $order->id,
            'ruleset' => $this->rulesetVersion(),
            'snapshot' => $snapshot,
            'reasons' => $reasons,
        ], JSON_UNESCAPED_UNICODE));

        return [
            'score' => $score,
            'band' => $band,
            'reasons' => $reasons,
            'signal_snapshot' => $snapshot,
            'ruleset_version' => $this->rulesetVersion(),
            'source_content_hash' => $hash,
        ];
    }

    public function band(int $score): string
    {
        if ($score >= (int) config('shopmind.ai.fraud.bands.high', 60)) {
            return 'high';
        }
        if ($score >= (int) config('shopmind.ai.fraud.bands.medium', 30)) {
            return 'medium';
        }

        return 'low';
    }

    /**
     * @return array{type: string, hash: string, user_id: ?int, guest_email: ?string}
     */
    private function identityKey(Order $order): array
    {
        if ($order->user_id) {
            return [
                'type' => 'user',
                'hash' => hash('sha256', 'user:'.(int) $order->user_id),
                'user_id' => (int) $order->user_id,
                'guest_email' => null,
            ];
        }

        $email = strtolower(trim((string) ($order->guest_email ?? '')));

        return [
            'type' => $email !== '' ? 'guest_email' : 'anonymous',
            'hash' => hash('sha256', $email !== '' ? 'guest:'.$email : 'anon:'.$order->id),
            'user_id' => null,
            'guest_email' => $email !== '' ? $email : null,
        ];
    }

    /**
     * @param  array{type: string, hash: string, user_id: ?int, guest_email: ?string}  $identity
     */
    private function failedPayments24h(Order $order, array $identity, CarbonImmutable $now): int
    {
        $orderIds = $this->identityOrderIds($identity, $now->subDay(), $now, $order->id);
        if ($orderIds === []) {
            return 0;
        }

        return (int) PaymentAttempt::query()
            ->whereIn('order_id', $orderIds)
            ->where('status', 'failed')
            ->whereBetween('attempted_at', [$now->subDay(), $now])
            ->count();
    }

    /**
     * @param  array{type: string, hash: string, user_id: ?int, guest_email: ?string}  $identity
     */
    private function priorOrders(Order $order, array $identity, CarbonImmutable $from, CarbonImmutable $to): int
    {
        return count($this->identityOrderIds($identity, $from, $to, $order->id));
    }

    /**
     * @param  array{type: string, hash: string, user_id: ?int, guest_email: ?string}  $identity
     * @return list<int>
     */
    private function identityOrderIds(array $identity, CarbonImmutable $from, CarbonImmutable $to, int $excludeOrderId): array
    {
        $query = Order::query()
            ->whereBetween('placed_at', [$from, $to])
            ->where('id', '!=', $excludeOrderId);

        if ($identity['type'] === 'user' && $identity['user_id']) {
            $query->where('user_id', $identity['user_id']);
        } elseif ($identity['type'] === 'guest_email' && $identity['guest_email']) {
            $query->whereNull('user_id')->whereRaw('LOWER(guest_email) = ?', [$identity['guest_email']]);
        } else {
            return [];
        }

        return $query->pluck('id')->map(fn ($id) => (int) $id)->all();
    }

    private function medianOrderTotal30d(CarbonImmutable $now): int
    {
        $totals = Order::query()
            ->whereBetween('placed_at', [$now->subDays(30), $now])
            ->whereNotIn('status', ['cancelled'])
            ->orderBy('total_amount_minor')
            ->pluck('total_amount_minor')
            ->map(fn ($v) => (int) $v)
            ->values()
            ->all();

        if ($totals === []) {
            return 0;
        }

        $mid = (int) floor((count($totals) - 1) / 2);

        return $totals[$mid];
    }

    private function shippingPhone(Order $order): ?string
    {
        $snap = $order->shipping_address_snapshot;
        if (! is_array($snap)) {
            return null;
        }
        $phone = preg_replace('/\D+/', '', (string) ($snap['phone'] ?? '')) ?? '';

        return strlen($phone) >= 8 ? $phone : null;
    }

    private function phoneReuseCount(Order $order, string $phoneDigits, CarbonImmutable $from, CarbonImmutable $to): int
    {
        // Compare normalized digits in PHP to avoid dialect-specific JSON SQL.
        $rows = Order::query()
            ->whereBetween('placed_at', [$from, $to])
            ->where('id', '!=', $order->id)
            ->get(['id', 'shipping_address_snapshot']);

        $count = 0;
        foreach ($rows as $row) {
            $other = $this->shippingPhone($row);
            if ($other !== null && hash_equals($phoneDigits, $other)) {
                $count++;
            }
        }

        return $count;
    }
}
