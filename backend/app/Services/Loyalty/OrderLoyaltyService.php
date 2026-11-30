<?php

namespace App\Services\Loyalty;

use App\Enums\PaymentStatus;
use App\Models\LoyaltyLedgerEntry;
use App\Models\Order;
use App\Models\Refund;
use App\Models\User;

/**
 * Award / redeem / reverse loyalty around verified commerce events.
 * Client-submitted balances are never trusted.
 */
class OrderLoyaltyService
{
    public function __construct(
        private readonly LoyaltyService $loyalty,
        private readonly ReferralService $referrals,
        private readonly RewardsSettings $settings,
    ) {}

    public function pointsForOrderMerchandise(Order $order): int
    {
        $rules = $this->settings->all();
        if (! $rules['loyalty_enabled']) {
            return 0;
        }

        $eligible = max(0, (int) $order->subtotal_amount_minor - (int) $order->discount_amount_minor);
        $rate = max(0, $rules['points_per_100_minor']);

        return (int) floor($eligible / 100) * $rate;
    }

    /**
     * After verified payment/collection — earn + referral qualify (idempotent).
     */
    public function onPaymentVerified(Order $order): void
    {
        if (! $order->user_id) {
            return;
        }

        if ($order->payment_status !== PaymentStatus::Paid) {
            return;
        }

        $user = User::query()->find($order->user_id);
        if (! $user) {
            return;
        }

        $points = $this->pointsForOrderMerchandise($order);
        if ($points > 0) {
            $this->loyalty->earn(
                $user,
                $points,
                'order',
                (int) $order->id,
                'order-earn-'.$order->id,
            );
        }

        $this->referrals->qualify($order->fresh());
    }

    /**
     * Burn an already server-validated point amount against an order (idempotent).
     */
    public function burnForOrder(User $user, Order $order, int $points): void
    {
        if ($points < 1) {
            return;
        }

        $this->loyalty->burn(
            $user,
            $points,
            'order',
            (int) $order->id,
            'order-burn-'.$order->id,
        );
    }

    /**
     * Reverse earned points proportionally when a refund posts.
     */
    public function onRefundPosted(Order $order, Refund $refund): void
    {
        if (! $order->user_id || $refund->status !== 'posted') {
            return;
        }

        $user = User::query()->find($order->user_id);
        if (! $user) {
            return;
        }

        $earn = LoyaltyLedgerEntry::query()
            ->where('reference_type', 'order')
            ->where('reference_id', $order->id)
            ->where('type', 'earn')
            ->where('idempotency_key', 'order-earn-'.$order->id)
            ->first();

        if (! $earn || (int) $earn->points_delta < 1) {
            return;
        }

        $orderTotal = max(1, (int) $order->total_amount_minor);
        $reversePoints = (int) floor(((int) $earn->points_delta) * ((int) $refund->amount_minor) / $orderTotal);
        if ($reversePoints < 1) {
            return;
        }

        $account = $this->loyalty->ensureAccount($user);
        $clawback = min($reversePoints, (int) $account->points_balance);
        if ($clawback < 1) {
            return;
        }

        $key = 'order-earn-reverse-refund-'.$refund->id;
        $this->loyalty->burn(
            $user,
            $clawback,
            'refund',
            (int) $refund->id,
            $key,
        );
    }

    /**
     * Restore burned points when an unpaid order is cancelled.
     */
    public function onOrderCancelledUnpaid(Order $order): void
    {
        if (! $order->user_id) {
            return;
        }

        if (in_array($order->payment_status, [PaymentStatus::Paid, PaymentStatus::PartiallyRefunded, PaymentStatus::Refunded], true)) {
            return;
        }

        $burn = LoyaltyLedgerEntry::query()
            ->where('reference_type', 'order')
            ->where('reference_id', $order->id)
            ->where('type', 'burn')
            ->where('idempotency_key', 'order-burn-'.$order->id)
            ->first();

        if (! $burn || (int) $burn->points_delta >= 0) {
            return;
        }

        $user = User::query()->find($order->user_id);
        if (! $user) {
            return;
        }

        $this->loyalty->reverseBurn(
            $user,
            abs((int) $burn->points_delta),
            'order_cancel',
            (int) $order->id,
            'order-burn-restore-'.$order->id,
        );
    }

    /**
     * Quote redeemable points for a logged-in customer (never mutates).
     *
     * @return array{available: int, max_redeemable: int, min_redeem: int, enabled: bool}
     */
    public function quoteRedemption(User $user, int $subtotalMinor): array
    {
        $rules = $this->settings->all();
        $account = $this->loyalty->ensureAccount($user);

        return [
            'enabled' => $rules['loyalty_enabled'],
            'available' => (int) $account->points_balance,
            'max_redeemable' => $rules['loyalty_enabled']
                ? $this->loyalty->maxRedeemablePoints($subtotalMinor, (int) $account->points_balance)
                : 0,
            'min_redeem' => $rules['min_redeem_points'],
            'points_per_100_minor' => $rules['points_per_100_minor'],
        ];
    }
}
