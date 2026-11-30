<?php

namespace App\Services\Finance;

use App\Models\PaymentAttempt;
use App\Models\PaymentSettlement;
use App\Models\PaymentTransaction;
use App\Models\Refund;
use App\Support\FinanceDate;
use Illuminate\Support\Facades\DB;

/**
 * Distinguishes attempts vs captures vs settlements — never double-count.
 */
class PaymentReportingService
{
    /**
     * @return array<string, mixed>
     */
    public function report(?string $from = null, ?string $to = null): array
    {
        $window = FinanceDate::dayWindow($from, $to);

        $attempts = PaymentAttempt::query()
            ->whereBetween('attempted_at', [$window['start'], $window['end']])
            ->select('status', DB::raw('COUNT(*) as c'), DB::raw('SUM(amount_minor) as s'))
            ->groupBy('status')
            ->get()
            ->keyBy('status');

        $captures = (int) PaymentTransaction::query()
            ->where('type', 'capture')
            ->where('status', 'posted')
            ->whereBetween('posted_at', [$window['start'], $window['end']])
            ->sum('amount_minor');

        $settlements = (int) PaymentSettlement::query()
            ->where('status', 'posted')
            ->whereBetween('settlement_date', [
                $window['start']->timezone(FinanceDate::timezone())->toDateString(),
                $window['end']->timezone(FinanceDate::timezone())->toDateString(),
            ])
            ->sum('net_amount_minor');

        $refunds = (int) Refund::query()
            ->whereIn('status', ['approved', 'posted', 'succeeded', 'completed'])
            ->whereBetween('created_at', [$window['start'], $window['end']])
            ->sum('amount_minor');

        $basis = config('shopmind.finance.recognized_revenue_basis', 'payment_captured');
        $recognized = $basis === 'payment_captured' ? $captures : $captures;

        return [
            'timezone' => $window['timezone'],
            'from' => $window['start']->timezone($window['timezone'])->toDateString(),
            'to' => $window['end']->timezone($window['timezone'])->toDateString(),
            'orders_vs_money' => [
                'note' => 'Use Analytics for orders_placed. This report is payment-ledger only.',
            ],
            'payment_attempts' => [
                'by_status' => $attempts->map(fn ($r) => [
                    'count' => (int) $r->c,
                    'amount_minor' => (int) $r->s,
                ])->all(),
                'source' => 'payment_attempts — informational; do not treat as captured cash',
            ],
            'payments_captured_amount_minor' => $captures,
            'settlements_received_amount_minor' => $settlements,
            'recognized_revenue_amount_minor' => $recognized,
            'refunds_posted_amount_minor' => $refunds,
            'anti_double_count' => [
                'Do not sum payment_attempts.succeeded with payment_transactions.capture.',
                'Settlements are bank receipts of prior captures — separate metric.',
            ],
            'sources' => [
                'payments_captured_amount_minor' => 'payment_transactions capture/posted',
                'settlements_received_amount_minor' => 'payment_settlements.net_amount_minor',
                'recognized_revenue_amount_minor' => 'config:'.$basis,
                'refunds_posted_amount_minor' => 'refunds',
            ],
        ];
    }
}
