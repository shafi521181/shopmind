<?php

namespace App\Services\Loyalty;

use App\Exceptions\DomainException;
use App\Models\GiftCard;
use App\Models\GiftCardLedgerEntry;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class GiftCardService
{
    public function __construct(
        private readonly RewardsLiabilityService $liability,
    ) {}

    /**
     * @return array{gift_card: GiftCard, plaintext_code: string}
     */
    public function issue(int $amountMinor, ?User $issuedTo = null, ?User $actor = null, ?\DateTimeInterface $expiresAt = null): array
    {
        if ($amountMinor < 1) {
            throw new DomainException('Gift card amount must be positive.', 422, 'invalid_amount');
        }

        $plaintext = strtoupper(bin2hex(random_bytes((int) config('shopmind.commerce.rewards.gift_card_code_bytes', 16) / 2)));
        $hash = hash('sha256', $plaintext);

        return DB::transaction(function () use ($amountMinor, $issuedTo, $actor, $expiresAt, $plaintext, $hash) {
            $card = GiftCard::query()->create([
                'code_hash' => $hash,
                'code_prefix' => substr($plaintext, 0, 4),
                'currency_code' => 'BDT',
                'initial_amount_minor' => $amountMinor,
                'balance_amount_minor' => $amountMinor,
                'status' => 'active',
                'issued_to_user_id' => $issuedTo?->id,
                'issued_by' => $actor?->id,
                'expires_at' => $expiresAt,
            ]);

            GiftCardLedgerEntry::query()->create([
                'gift_card_id' => $card->id,
                'entry_ref' => 'GCL-'.strtoupper(Str::random(10)),
                'idempotency_key' => 'issue-'.$card->id,
                'type' => 'issue',
                'amount_minor_delta' => $amountMinor,
                'balance_after_minor' => $amountMinor,
                'currency_code' => 'BDT',
                'occurred_at' => now(),
            ]);

            $this->liability->record('gift_card', $amountMinor, GiftCard::class, $card->id, $amountMinor);

            return ['gift_card' => $card, 'plaintext_code' => $plaintext];
        });
    }

    public function redeem(string $plaintextCode, int $amountMinor, string $referenceType, int $referenceId, ?string $idempotencyKey = null): GiftCard
    {
        if ($amountMinor < 1) {
            throw new DomainException('Redeem amount must be positive.', 422, 'invalid_amount');
        }

        if ($idempotencyKey) {
            $existing = GiftCardLedgerEntry::query()->where('idempotency_key', $idempotencyKey)->first();
            if ($existing) {
                return GiftCard::query()->findOrFail($existing->gift_card_id);
            }
        }

        $hash = hash('sha256', strtoupper(trim($plaintextCode)));

        return DB::transaction(function () use ($hash, $amountMinor, $referenceType, $referenceId, $idempotencyKey) {
            $card = GiftCard::query()->where('code_hash', $hash)->lockForUpdate()->first();
            if (! $card || ! $card->isRedeemable()) {
                throw new DomainException('Gift card is invalid or expired.', 422, 'invalid_gift_card');
            }
            if ($card->balance_amount_minor < $amountMinor) {
                throw new DomainException('Insufficient gift card balance.', 422, 'insufficient_gift_card');
            }

            $balance = $card->balance_amount_minor - $amountMinor;
            $card->balance_amount_minor = $balance;
            if ($balance === 0) {
                $card->status = 'depleted';
            }
            $card->save();

            GiftCardLedgerEntry::query()->create([
                'gift_card_id' => $card->id,
                'entry_ref' => 'GCL-'.strtoupper(Str::random(10)),
                'idempotency_key' => $idempotencyKey,
                'type' => 'redeem',
                'amount_minor_delta' => -$amountMinor,
                'balance_after_minor' => $balance,
                'currency_code' => $card->currency_code,
                'reference_type' => $referenceType,
                'reference_id' => $referenceId,
                'occurred_at' => now(),
            ]);

            $this->liability->record('gift_card', -$amountMinor, $referenceType, $referenceId, $balance);

            return $card->fresh();
        });
    }

    public function reverseRedeem(GiftCard $card, int $amountMinor, string $referenceType, int $referenceId, ?string $idempotencyKey = null): GiftCard
    {
        if ($idempotencyKey) {
            $existing = GiftCardLedgerEntry::query()->where('idempotency_key', $idempotencyKey)->first();
            if ($existing) {
                return $card->fresh();
            }
        }

        return DB::transaction(function () use ($card, $amountMinor, $referenceType, $referenceId, $idempotencyKey) {
            $locked = GiftCard::query()->whereKey($card->id)->lockForUpdate()->firstOrFail();
            $balance = $locked->balance_amount_minor + $amountMinor;
            $locked->balance_amount_minor = $balance;
            $locked->status = 'active';
            $locked->save();

            GiftCardLedgerEntry::query()->create([
                'gift_card_id' => $locked->id,
                'entry_ref' => 'GCL-'.strtoupper(Str::random(10)),
                'idempotency_key' => $idempotencyKey,
                'type' => 'reverse',
                'amount_minor_delta' => $amountMinor,
                'balance_after_minor' => $balance,
                'currency_code' => $locked->currency_code,
                'reference_type' => $referenceType,
                'reference_id' => $referenceId,
                'occurred_at' => now(),
            ]);

            $this->liability->record('gift_card', $amountMinor, $referenceType, $referenceId, $balance);

            return $locked->fresh();
        });
    }
}
