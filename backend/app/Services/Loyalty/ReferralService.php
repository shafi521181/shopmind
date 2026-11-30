<?php

namespace App\Services\Loyalty;

use App\Enums\PaymentStatus;
use App\Exceptions\DomainException;
use App\Models\Order;
use App\Models\Referral;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ReferralService
{
    public function __construct(
        private readonly LoyaltyService $loyalty,
        private readonly RewardsSettings $settings,
    ) {}

    /**
     * One owned active code per referrer (reuse until rewarded).
     */
    public function createCode(User $referrer): Referral
    {
        $existing = Referral::query()
            ->where('referrer_user_id', $referrer->id)
            ->whereNull('referee_user_id')
            ->where('reward_status', 'pending')
            ->latest('id')
            ->first();

        if ($existing) {
            return $existing;
        }

        $reward = (int) $this->settings->get('referral_reward_points', 100);

        return Referral::query()->create([
            'referrer_user_id' => $referrer->id,
            'code' => 'REF-'.strtoupper(Str::random(8)),
            'status' => 'pending',
            'reward_points' => $reward,
            'reward_status' => 'pending',
        ]);
    }

    public function attachReferee(string $code, User $referee): Referral
    {
        return DB::transaction(function () use ($code, $referee) {
            $referral = Referral::query()
                ->where('code', strtoupper(trim($code)))
                ->lockForUpdate()
                ->first();

            if (! $referral) {
                throw new DomainException('Referral code not found.', 404, 'referral_not_found');
            }
            if ($referral->referrer_user_id === $referee->id) {
                throw new DomainException('Cannot use your own referral code.', 422, 'referral_self');
            }
            if ($referral->referee_user_id !== null && $referral->referee_user_id !== $referee->id) {
                throw new DomainException('Referral code already used.', 422, 'referral_used');
            }

            $alreadyAttached = Referral::query()
                ->where('referee_user_id', $referee->id)
                ->where('id', '!=', $referral->id)
                ->exists();
            if ($alreadyAttached) {
                throw new DomainException('You already used a referral code.', 422, 'referral_already_attached');
            }

            if ($referral->referee_user_id === $referee->id) {
                return $referral;
            }

            $referral->referee_user_id = $referee->id;
            $referral->status = 'attached';
            $referral->save();

            return $referral->fresh();
        });
    }

    /**
     * Qualify referral only after verified paid order meeting minimum — not on signup.
     */
    public function qualify(Order $order): ?Referral
    {
        if (! $order->user_id) {
            return null;
        }

        if ($order->payment_status !== PaymentStatus::Paid) {
            return null;
        }

        $min = (int) $this->settings->get('referral_min_order_minor', 100000);
        if ((int) $order->total_amount_minor < $min) {
            return null;
        }

        return DB::transaction(function () use ($order) {
            $referral = Referral::query()
                ->where('referee_user_id', $order->user_id)
                ->whereIn('status', ['attached', 'pending'])
                ->where('reward_status', 'pending')
                ->lockForUpdate()
                ->latest('id')
                ->first();

            if (! $referral) {
                return null;
            }

            if ($referral->referrer_user_id === $order->user_id) {
                return null;
            }

            $referral->status = 'qualified';
            $referral->qualified_at = now();
            $referral->qualifying_order_id = $order->id;
            $referral->save();

            $referrer = User::query()->find($referral->referrer_user_id);
            if ($referrer) {
                $this->loyalty->earn(
                    $referrer,
                    (int) $referral->reward_points,
                    'referral',
                    $referral->id,
                    'referral-reward-'.$referral->id,
                );
                $referral->reward_status = 'granted';
                $referral->save();
            }

            return $referral->fresh();
        });
    }

    public function mine(User $user)
    {
        return Referral::query()
            ->where('referrer_user_id', $user->id)
            ->latest('id')
            ->get();
    }
}
