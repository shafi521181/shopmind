<?php

namespace App\Services\Loyalty;

use App\Models\RewardsLiabilityEntry;
use Illuminate\Support\Str;

class RewardsLiabilityService
{
    /**
     * Append-only liability journal for financial auditability.
     *
     * @param  array<string, mixed>  $meta
     */
    public function record(
        string $liabilityType,
        int $amountMinorDelta,
        ?string $referenceType = null,
        ?int $referenceId = null,
        ?int $balanceAfter = null,
        array $meta = [],
        string $currency = 'BDT',
    ): RewardsLiabilityEntry {
        return RewardsLiabilityEntry::query()->create([
            'entry_ref' => 'RLB-'.strtoupper(Str::random(12)),
            'liability_type' => $liabilityType,
            'currency_code' => $currency,
            'amount_minor_delta' => $amountMinorDelta,
            'balance_after_minor' => $balanceAfter,
            'reference_type' => $referenceType,
            'reference_id' => $referenceId,
            'meta' => $meta !== [] ? $meta : null,
            'occurred_at' => now(),
        ]);
    }
}
