<?php

namespace App\Services\Finance;

use App\Exceptions\DomainException;
use App\Models\PaymentSettlement;
use App\Models\PaymentSettlementLine;
use App\Models\PaymentTransaction;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Services\Payments\Support\PayloadSanitizer;
use App\Support\FinanceDate;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class SettlementImportService
{
    public function __construct(
        private readonly AuditLogger $audit,
        private readonly ReconciliationExceptionService $exceptions,
        private readonly PeriodCloseService $periods,
    ) {}

    /**
     * Import a gateway settlement batch. Idempotent on idempotency_key.
     *
     * @param  array{
     *   idempotency_key?: string|null,
     *   provider: string,
     *   settlement_date: string,
     *   gross_amount_minor: int,
     *   fee_amount_minor?: int,
     *   net_amount_minor: int,
     *   bank_reference?: string|null,
     *   batch_ref?: string|null,
     *   lines?: list<array{provider_txn_id?: string|null, amount_minor: int, order_id?: int|null}>,
     *   payload?: array<string, mixed>
     * }  $data
     */
    public function import(array $data, User $actor): PaymentSettlement
    {
        $this->periods->assertPeriodOpenForDate($data['settlement_date']);

        if (! empty($data['idempotency_key'])) {
            $existing = PaymentSettlement::query()->where('idempotency_key', $data['idempotency_key'])->first();
            if ($existing) {
                return $existing->load('lines');
            }
        }

        return DB::transaction(function () use ($data, $actor) {
            $settlement = PaymentSettlement::query()->create([
                'settlement_ref' => 'STL-'.strtoupper(Str::random(10)),
                'idempotency_key' => $data['idempotency_key'] ?? null,
                'batch_ref' => $data['batch_ref'] ?? null,
                'bank_reference' => $data['bank_reference'] ?? null,
                'provider' => $data['provider'],
                'currency_code' => config('shopmind.finance.currency_code', 'BDT'),
                'gross_amount_minor' => (int) $data['gross_amount_minor'],
                'fee_amount_minor' => (int) ($data['fee_amount_minor'] ?? 0),
                'net_amount_minor' => (int) $data['net_amount_minor'],
                'settlement_date' => $data['settlement_date'],
                'status' => 'posted',
                'imported_by' => $actor->id,
                'imported_at' => FinanceDate::now(),
                'payload' => PayloadSanitizer::sanitize($data['payload'] ?? []),
                'reconciliation_status' => 'unmatched',
            ]);

            $matched = 0;
            $unmatched = 0;
            foreach ($data['lines'] ?? [] as $line) {
                $txn = null;
                if (! empty($line['provider_txn_id'])) {
                    $txn = PaymentTransaction::query()
                        ->where('provider_txn_id', $line['provider_txn_id'])
                        ->where('type', 'capture')
                        ->where('status', 'posted')
                        ->first();
                }

                $status = $txn ? 'matched' : 'unmatched';
                if ($txn) {
                    $matched++;
                } else {
                    $unmatched++;
                }

                $settlementLine = PaymentSettlementLine::query()->create([
                    'payment_settlement_id' => $settlement->id,
                    'payment_transaction_id' => $txn?->id,
                    'order_id' => $txn?->order_id ?? ($line['order_id'] ?? null),
                    'provider_txn_id' => $line['provider_txn_id'] ?? null,
                    'amount_minor' => (int) $line['amount_minor'],
                    'match_status' => $status,
                ]);

                if ($status === 'unmatched') {
                    $this->exceptions->open([
                        'source_type' => 'settlement_line',
                        'source_id' => $settlementLine->id,
                        'reason_code' => 'unmatched_settlement_line',
                        'amount_minor' => (int) $line['amount_minor'],
                        'notes' => 'Settlement line could not match a posted capture transaction.',
                    ], $actor);
                }
            }

            $settlement->reconciliation_status = $unmatched === 0 && $matched > 0
                ? 'matched'
                : ($matched > 0 ? 'partial' : ($unmatched > 0 ? 'exception' : 'unmatched'));
            $settlement->save();

            $this->audit->record('finance.settlement.imported', $settlement, null, [
                'settlement_ref' => $settlement->settlement_ref,
                'net_amount_minor' => $settlement->net_amount_minor,
                'reconciliation_status' => $settlement->reconciliation_status,
            ], $actor);

            return $settlement->fresh('lines');
        });
    }
}
