<?php

namespace App\Services\Finance;

use App\Models\PosShift;
use App\Models\ReconciliationRecord;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Support\FinanceDate;
use Illuminate\Support\Str;

class PosReconciliationReportService
{
    public function __construct(
        private readonly AuditLogger $audit,
        private readonly ReconciliationExceptionService $exceptions,
    ) {}

    /**
     * Promote a closed POS shift till variance into finance reconciliation controls.
     */
    public function fromShift(PosShift $shift, User $actor): ReconciliationRecord
    {
        if ($shift->status !== 'closed') {
            throw new \App\Exceptions\DomainException('Shift must be closed first.', 422, 'shift_not_closed');
        }

        $variance = (int) ($shift->cash_variance_amount_minor ?? 0);
        $record = ReconciliationRecord::query()->create([
            'reconciliation_ref' => 'REC-POS-'.strtoupper(Str::random(8)),
            'source' => 'pos',
            'type' => 'pos',
            'period_key' => FinanceDate::periodKey($shift->closed_at ? FinanceDate::parse($shift->closed_at->toIso8601String()) : null),
            'status' => $variance === 0 ? 'posted' : 'exception',
            'exception_status' => $variance === 0 ? 'none' : 'open',
            'expected_amount_minor' => (int) $shift->expected_cash_amount_minor,
            'actual_amount_minor' => (int) $shift->counted_cash_amount_minor,
            'variance_amount_minor' => $variance,
            'currency_code' => $shift->currency_code ?? 'BDT',
            'payload' => [
                'pos_shift_id' => $shift->id,
                'pos_register_id' => $shift->pos_register_id,
            ],
            'reconciled_at' => FinanceDate::now(),
            'reconciled_by' => $actor->id,
        ]);

        if ($variance !== 0) {
            $this->exceptions->open([
                'reconciliation_record_id' => $record->id,
                'source_type' => 'pos_shift',
                'source_id' => $shift->id,
                'reason_code' => 'pos_cash_variance',
                'amount_minor' => $variance,
                'notes' => $shift->reconciliation_notes,
            ], $actor);
        }

        $this->audit->record('finance.pos.reconciled', $record, null, [
            'variance_amount_minor' => $variance,
        ], $actor);

        return $record->load('exceptions');
    }
}
