<?php

namespace App\Services\Loyalty;

use App\Exceptions\DomainException;
use App\Models\LoyaltyAccount;
use App\Models\LoyaltyLedgerEntry;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class LoyaltyService
{
    public function __construct(
        private readonly RewardsLiabilityService $liability,
        private readonly RewardsSettings $settings,
    ) {}

    public function ensureAccount(User $user): LoyaltyAccount
    {
        return LoyaltyAccount::query()->firstOrCreate(
            ['user_id' => $user->id],
            ['tier_code' => 'standard', 'points_balance' => 0, 'status' => 'active'],
        );
    }

    public function earn(User $user, int $points, string $referenceType, int $referenceId, ?string $idempotencyKey = null): LoyaltyLedgerEntry
    {
        if ($points < 1) {
            throw new DomainException('Earn points must be positive.', 422, 'invalid_points');
        }
        if (! $this->settings->get('loyalty_enabled', true)) {
            throw new DomainException('Loyalty program is disabled.', 422, 'loyalty_disabled');
        }

        if ($idempotencyKey) {
            $existing = LoyaltyLedgerEntry::query()->where('idempotency_key', $idempotencyKey)->first();
            if ($existing) {
                return $existing;
            }
        }

        return DB::transaction(function () use ($user, $points, $referenceType, $referenceId, $idempotencyKey) {
            $account = LoyaltyAccount::query()->where('user_id', $user->id)->lockForUpdate()->first();
            if (! $account) {
                $account = $this->ensureAccount($user);
                $account = LoyaltyAccount::query()->whereKey($account->id)->lockForUpdate()->firstOrFail();
            }

            $balance = $account->points_balance + $points;
            $entry = LoyaltyLedgerEntry::query()->create([
                'loyalty_account_id' => $account->id,
                'entry_ref' => 'LYL-'.strtoupper(Str::random(10)),
                'idempotency_key' => $idempotencyKey,
                'type' => 'earn',
                'points_delta' => $points,
                'points_balance_after' => $balance,
                'reference_type' => $referenceType,
                'reference_id' => $referenceId,
                'occurred_at' => now(),
                'expires_at' => now()->addDays((int) $this->settings->get('points_expire_days', 365)),
            ]);

            $account->points_balance = $balance;
            $account->lifetime_earned = $account->lifetime_earned + $points;
            $account->last_earned_at = now();
            $account->save();

            $this->liability->record('loyalty_points', $points, $referenceType, $referenceId, $balance, [
                'entry_ref' => $entry->entry_ref,
            ]);

            return $entry;
        });
    }

    public function burn(User $user, int $points, string $referenceType, int $referenceId, ?string $idempotencyKey = null): LoyaltyLedgerEntry
    {
        if ($points < 1) {
            throw new DomainException('Burn points must be positive.', 422, 'invalid_points');
        }

        if ($idempotencyKey) {
            $existing = LoyaltyLedgerEntry::query()->where('idempotency_key', $idempotencyKey)->first();
            if ($existing) {
                return $existing;
            }
        }

        return DB::transaction(function () use ($user, $points, $referenceType, $referenceId, $idempotencyKey) {
            $account = LoyaltyAccount::query()->where('user_id', $user->id)->lockForUpdate()->first();
            if (! $account || $account->points_balance < $points) {
                throw new DomainException('Insufficient loyalty points.', 422, 'insufficient_points');
            }

            $balance = $account->points_balance - $points;
            $entry = LoyaltyLedgerEntry::query()->create([
                'loyalty_account_id' => $account->id,
                'entry_ref' => 'LYL-'.strtoupper(Str::random(10)),
                'idempotency_key' => $idempotencyKey,
                'type' => 'burn',
                'points_delta' => -$points,
                'points_balance_after' => $balance,
                'reference_type' => $referenceType,
                'reference_id' => $referenceId,
                'occurred_at' => now(),
            ]);

            $account->points_balance = $balance;
            $account->lifetime_burned = $account->lifetime_burned + $points;
            $account->save();

            $this->liability->record('loyalty_points', -$points, $referenceType, $referenceId, $balance, [
                'entry_ref' => $entry->entry_ref,
            ]);

            return $entry;
        });
    }

    public function maxRedeemablePoints(int $subtotalMinor, int $availablePoints): int
    {
        $bps = (int) $this->settings->get('max_redeem_percent_bps', 5000);
        $capBySubtotal = (int) floor($subtotalMinor * $bps / 10000);

        return min(max(0, $availablePoints), max(0, $capBySubtotal));
    }

    public function reverseBurn(User $user, int $points, string $referenceType, int $referenceId, ?string $idempotencyKey = null): LoyaltyLedgerEntry
    {
        return $this->earn(
            $user,
            $points,
            $referenceType,
            $referenceId,
            $idempotencyKey ?? ('reverse-burn-'.$referenceType.'-'.$referenceId)
        );
    }

    /**
     * Immutable ledger page for the owning customer only.
     */
    public function ledgerFor(User $user, int $perPage = 25)
    {
        $account = $this->ensureAccount($user);

        return LoyaltyLedgerEntry::query()
            ->where('loyalty_account_id', $account->id)
            ->orderByDesc('id')
            ->paginate(min(max($perPage, 1), 100));
    }
}
