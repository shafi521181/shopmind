<?php

namespace App\Services\Loyalty;

use App\Exceptions\DomainException;
use App\Models\StoreCreditAccount;
use App\Models\StoreCreditLedgerEntry;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class StoreCreditService
{
    public function __construct(
        private readonly RewardsLiabilityService $liability,
    ) {}

    public function ensureAccount(User $user, string $currency = 'BDT'): StoreCreditAccount
    {
        return StoreCreditAccount::query()->firstOrCreate(
            ['user_id' => $user->id],
            ['currency_code' => $currency, 'balance_amount_minor' => 0],
        );
    }

    public function credit(User $user, int $amountMinor, string $type, string $referenceType, int $referenceId, ?string $idempotencyKey = null): StoreCreditLedgerEntry
    {
        if ($amountMinor < 1) {
            throw new DomainException('Credit amount must be positive.', 422, 'invalid_amount');
        }

        if ($idempotencyKey) {
            $existing = StoreCreditLedgerEntry::query()->where('idempotency_key', $idempotencyKey)->first();
            if ($existing) {
                return $existing;
            }
        }

        return DB::transaction(function () use ($user, $amountMinor, $type, $referenceType, $referenceId, $idempotencyKey) {
            $account = $this->ensureAccount($user);
            $account = StoreCreditAccount::query()->whereKey($account->id)->lockForUpdate()->firstOrFail();
            $balance = $account->balance_amount_minor + $amountMinor;
            $entry = StoreCreditLedgerEntry::query()->create([
                'store_credit_account_id' => $account->id,
                'entry_ref' => 'SCR-'.strtoupper(Str::random(10)),
                'idempotency_key' => $idempotencyKey,
                'type' => $type,
                'amount_minor_delta' => $amountMinor,
                'balance_after_minor' => $balance,
                'currency_code' => $account->currency_code,
                'reference_type' => $referenceType,
                'reference_id' => $referenceId,
                'occurred_at' => now(),
            ]);
            $account->balance_amount_minor = $balance;
            $account->save();

            $this->liability->record('store_credit', $amountMinor, $referenceType, $referenceId, $balance);

            return $entry;
        });
    }

    public function debit(User $user, int $amountMinor, string $referenceType, int $referenceId, ?string $idempotencyKey = null): StoreCreditLedgerEntry
    {
        if ($amountMinor < 1) {
            throw new DomainException('Debit amount must be positive.', 422, 'invalid_amount');
        }

        if ($idempotencyKey) {
            $existing = StoreCreditLedgerEntry::query()->where('idempotency_key', $idempotencyKey)->first();
            if ($existing) {
                return $existing; // double redemption prevention
            }
        }

        return DB::transaction(function () use ($user, $amountMinor, $referenceType, $referenceId, $idempotencyKey) {
            $account = StoreCreditAccount::query()->where('user_id', $user->id)->lockForUpdate()->first();
            if (! $account || $account->balance_amount_minor < $amountMinor) {
                throw new DomainException('Insufficient store credit.', 422, 'insufficient_store_credit');
            }
            $balance = $account->balance_amount_minor - $amountMinor;
            $entry = StoreCreditLedgerEntry::query()->create([
                'store_credit_account_id' => $account->id,
                'entry_ref' => 'SCR-'.strtoupper(Str::random(10)),
                'idempotency_key' => $idempotencyKey,
                'type' => 'redeem',
                'amount_minor_delta' => -$amountMinor,
                'balance_after_minor' => $balance,
                'currency_code' => $account->currency_code,
                'reference_type' => $referenceType,
                'reference_id' => $referenceId,
                'occurred_at' => now(),
            ]);
            $account->balance_amount_minor = $balance;
            $account->save();

            $this->liability->record('store_credit', -$amountMinor, $referenceType, $referenceId, $balance);

            return $entry;
        });
    }
}
