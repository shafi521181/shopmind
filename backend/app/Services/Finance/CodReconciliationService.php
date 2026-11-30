<?php

namespace App\Services\Finance;

use App\Models\CodCollection;
use App\Models\CodRemittance;
use App\Models\ReconciliationRecord;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Support\FinanceDate;
use Illuminate\Support\Str;

class CodReconciliationService
{
    public function __construct(
        private readonly AuditLogger $audit,
        private readonly ReconciliationExceptionService $exceptions,
    ) {}

    /**
     * Compare collected COD vs remitted amounts for a courier remittance.
     */
    public function reconcileRemittance(CodRemittance $remittance, User $actor): ReconciliationRecord
    {
        $remittance->load('items');
        $expected = (int) $remittance->items->sum('amount_minor');
        $actual = (int) $remittance->net_amount_minor;
        $variance = $actual - $expected;

        $record = ReconciliationRecord::query()->create([
            'reconciliation_ref' => 'REC-COD-'.strtoupper(Str::random(8)),
            'source' => 'cod',
            'type' => 'cod',
            'period_key' => FinanceDate::periodKey(),
            'status' => $variance === 0 ? 'posted' : 'exception',
            'exception_status' => $variance === 0 ? 'none' : 'open',
            'expected_amount_minor' => $expected,
            'actual_amount_minor' => $actual,
            'variance_amount_minor' => $variance,
            'currency_code' => $remittance->currency_code ?? 'BDT',
            'payload' => [
                'cod_remittance_id' => $remittance->id,
                'remittance_ref' => $remittance->remittance_ref,
                'collections_due' => (int) CodCollection::query()->where('collection_status', 'pending')->count(),
            ],
            'reconciled_at' => FinanceDate::now(),
            'reconciled_by' => $actor->id,
        ]);

        if ($variance !== 0) {
            $this->exceptions->open([
                'reconciliation_record_id' => $record->id,
                'source_type' => 'cod_remittance',
                'source_id' => $remittance->id,
                'reason_code' => 'cod_variance',
                'amount_minor' => $variance,
                'notes' => 'COD remittance net differs from item sum.',
            ], $actor);
        } else {
            $remittance->status = 'reconciled';
            $remittance->reconciled_at = FinanceDate::now();
            $remittance->reconciled_by = $actor->id;
            $remittance->save();
        }

        $this->audit->record('finance.cod.reconciled', $record, null, [
            'variance_amount_minor' => $variance,
        ], $actor);

        return $record->load('exceptions');
    }
}
