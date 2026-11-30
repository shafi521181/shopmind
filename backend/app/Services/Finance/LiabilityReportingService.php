<?php

namespace App\Services\Finance;

use App\Models\GiftCard;
use App\Models\LoyaltyAccount;
use App\Models\RewardsLiabilityEntry;
use App\Models\StoreCreditAccount;
use App\Support\FinanceDate;

class LiabilityReportingService
{
    /**
     * @return array<string, mixed>
     */
    public function snapshot(): array
    {
        $gift = (int) GiftCard::query()->where('status', 'active')->sum('balance_amount_minor');
        $store = (int) StoreCreditAccount::query()->sum('balance_amount_minor');
        $points = (int) LoyaltyAccount::query()->where('status', 'active')->sum('points_balance');

        $journal = RewardsLiabilityEntry::query()
            ->selectRaw('liability_type, SUM(amount_minor_delta) as delta_sum')
            ->groupBy('liability_type')
            ->pluck('delta_sum', 'liability_type')
            ->all();

        return [
            'as_of' => FinanceDate::now()->toIso8601String(),
            'timezone' => FinanceDate::timezone(),
            'gift_card_liability_minor' => $gift,
            'store_credit_liability_minor' => $store,
            'loyalty_points_outstanding' => $points,
            'loyalty_financial_adjustments' => $journal,
            'assumptions' => [
                'Gift card liability = active card balances (not issued-but-unactivated).',
                'Loyalty points are not converted to BDT here; journal deltas are monetary adjustments only.',
                'Does not invent redemption valuations.',
            ],
            'sources' => [
                'gift_card_liability_minor' => 'gift_cards.balance_amount_minor',
                'store_credit_liability_minor' => 'store_credit_accounts.balance_amount_minor',
                'loyalty_points_outstanding' => 'loyalty_accounts.points_balance',
                'loyalty_financial_adjustments' => 'rewards_liability_entries.amount_minor_delta',
            ],
        ];
    }
}
