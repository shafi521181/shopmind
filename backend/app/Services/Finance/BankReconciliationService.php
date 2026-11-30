<?php

namespace App\Services\Finance;

use App\Exceptions\DomainException;
use App\Models\BankStatementImport;
use App\Models\BankStatementLine;
use App\Models\CodRemittance;
use App\Models\PaymentSettlement;
use App\Models\ReconciliationRecord;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Support\FinanceDate;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BankReconciliationService
{
    public function __construct(
        private readonly AuditLogger $audit,
        private readonly ReconciliationExceptionService $exceptions,
        private readonly PeriodCloseService $periods,
    ) {}

    /**
     * @param  array{
     *   idempotency_key?: string|null,
     *   bank_name?: string|null,
     *   account_number?: string|null,
     *   statement_from: string,
     *   statement_to: string,
     *   lines: list<array{value_date: string, description: string, amount_minor: int, bank_txn_ref?: string|null}>
     * }  $data
     */
    public function importStatement(array $data, User $actor): BankStatementImport
    {
        $this->periods->assertPeriodOpenForDate($data['statement_to']);

        if (! empty($data['idempotency_key'])) {
            $existing = BankStatementImport::query()->where('idempotency_key', $data['idempotency_key'])->first();
            if ($existing) {
                return $existing->load('lines');
            }
        }

        if (empty($data['lines'])) {
            throw new DomainException('Bank statement requires lines.', 422, 'bank_lines_required');
        }

        return DB::transaction(function () use ($data, $actor) {
            $import = BankStatementImport::query()->create([
                'import_ref' => 'BSI-'.strtoupper(Str::random(10)),
                'idempotency_key' => $data['idempotency_key'] ?? null,
                'bank_name' => $data['bank_name'] ?? null,
                'account_mask' => FinanceDate::maskAccount($data['account_number'] ?? null),
                'currency_code' => config('shopmind.finance.currency_code', 'BDT'),
                'statement_from' => $data['statement_from'],
                'statement_to' => $data['statement_to'],
                'status' => 'imported',
                'imported_by' => $actor->id,
                'imported_at' => FinanceDate::now(),
            ]);

            foreach ($data['lines'] as $line) {
                BankStatementLine::query()->create([
                    'bank_statement_import_id' => $import->id,
                    'value_date' => $line['value_date'],
                    'description' => $line['description'],
                    'amount_minor' => (int) $line['amount_minor'],
                    'bank_txn_ref' => $line['bank_txn_ref'] ?? null,
                    'match_status' => 'unmatched',
                ]);
            }

            $this->audit->record('finance.bank_statement.imported', $import, null, [
                'import_ref' => $import->import_ref,
                'account_mask' => $import->account_mask,
                'line_count' => count($data['lines']),
            ], $actor);

            return $import->fresh('lines');
        });
    }

    public function autoMatch(BankStatementImport $import, User $actor): ReconciliationRecord
    {
        return DB::transaction(function () use ($import, $actor) {
            $import->load('lines');
            $expected = 0;
            $actual = 0;
            $matched = 0;

            foreach ($import->lines as $line) {
                $actual += (int) $line->amount_minor;

                $settlement = PaymentSettlement::query()
                    ->where('net_amount_minor', $line->amount_minor)
                    ->whereDate('settlement_date', $line->value_date)
                    ->where('reconciliation_status', '!=', 'matched')
                    ->first();

                if ($settlement) {
                    $line->match_status = 'matched';
                    $line->payment_settlement_id = $settlement->id;
                    $line->save();
                    $settlement->reconciliation_status = 'matched';
                    $settlement->save();
                    $matched++;
                    $expected += (int) $settlement->net_amount_minor;

                    continue;
                }

                $remittance = CodRemittance::query()
                    ->whereIn('status', ['received', 'reconciled'])
                    ->where('net_amount_minor', $line->amount_minor)
                    ->where(function ($q) use ($line) {
                        $q->whereNull('remittance_date')
                            ->orWhereDate('remittance_date', $line->value_date);
                    })
                    ->first();

                if ($remittance) {
                    $line->match_status = 'matched';
                    $line->cod_remittance_id = $remittance->id;
                    $line->save();
                    $matched++;
                    $expected += (int) $remittance->net_amount_minor;

                    continue;
                }

                $this->exceptions->open([
                    'source_type' => 'bank_line',
                    'source_id' => $line->id,
                    'reason_code' => 'unmatched_bank_line',
                    'amount_minor' => (int) $line->amount_minor,
                    'notes' => 'No settlement or COD remittance match.',
                ], $actor);
            }

            $variance = $actual - $expected;
            $record = ReconciliationRecord::query()->create([
                'reconciliation_ref' => 'REC-'.strtoupper(Str::random(10)),
                'source' => 'bank',
                'type' => 'bank',
                'period_key' => FinanceDate::periodKey(),
                'status' => $variance === 0 && $matched === $import->lines->count() ? 'posted' : 'exception',
                'exception_status' => $variance === 0 ? 'none' : 'open',
                'expected_amount_minor' => $expected,
                'actual_amount_minor' => $actual,
                'variance_amount_minor' => $variance,
                'currency_code' => $import->currency_code,
                'payload' => [
                    'bank_statement_import_id' => $import->id,
                    'matched_lines' => $matched,
                    'timezone' => FinanceDate::timezone(),
                ],
                'reconciled_at' => FinanceDate::now(),
                'reconciled_by' => $actor->id,
            ]);

            $import->status = 'reconciling';
            $import->save();

            $this->audit->record('finance.bank.reconciled', $record, null, [
                'variance_amount_minor' => $variance,
            ], $actor);

            return $record->load('exceptions');
        });
    }
}
