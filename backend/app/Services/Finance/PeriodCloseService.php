<?php

namespace App\Services\Finance;

use App\Exceptions\DomainException;
use App\Models\FinanceApproval;
use App\Models\FinancePeriod;
use App\Models\ReconciliationException;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Support\FinanceDate;
use Illuminate\Support\Str;

class PeriodCloseService
{
    public function __construct(
        private readonly AuditLogger $audit,
        private readonly FinanceApprovalService $approvals,
    ) {}

    public function ensurePeriod(string $periodKey): FinancePeriod
    {
        $period = FinancePeriod::query()->where('period_key', $periodKey)->first();
        if ($period) {
            return $period;
        }

        $start = FinanceDate::parse($periodKey.'-01')->startOfMonth();

        return FinancePeriod::query()->create([
            'period_key' => $periodKey,
            'starts_on' => $start->toDateString(),
            'ends_on' => $start->copy()->endOfMonth()->toDateString(),
            'status' => 'open',
        ]);
    }

    public function assertPeriodOpenForDate(string $date): void
    {
        $key = FinanceDate::parse($date)->format('Y-m');
        $period = FinancePeriod::query()->where('period_key', $key)->first();
        if ($period && $period->status === 'closed') {
            throw new DomainException('Finance period is closed.', 422, 'period_closed');
        }
    }

    public function requestClose(string $periodKey, User $actor, ?string $notes = null): FinanceApproval
    {
        $period = $this->ensurePeriod($periodKey);
        if ($period->status === 'closed') {
            throw new DomainException('Period already closed.', 422, 'period_already_closed');
        }

        $openExceptions = ReconciliationException::query()
            ->whereIn('status', ['open', 'investigating'])
            ->whereHas('record', fn ($q) => $q->where('period_key', $periodKey))
            ->count();

        // Also count exceptions without record but created in period month — soft check via notes in approval
        return $this->approvals->request(
            subjectType: 'finance_period',
            subjectId: $period->id,
            action: 'period_close',
            actor: $actor,
            payload: [
                'period_key' => $periodKey,
                'open_exceptions_on_records' => $openExceptions,
                'notes' => $notes,
            ],
            notes: $notes,
        );
    }

    public function close(FinancePeriod $period, User $actor, ?string $notes = null): FinancePeriod
    {
        if ($period->status === 'closed') {
            return $period;
        }

        if (config('shopmind.finance.require_approval_for_period_close', true)) {
            $approved = FinanceApproval::query()
                ->where('subject_type', 'finance_period')
                ->where('subject_id', $period->id)
                ->where('action', 'period_close')
                ->where('status', 'approved')
                ->exists();
            if (! $approved) {
                throw new DomainException('Period close requires finance approval.', 422, 'period_close_not_approved');
            }
        }

        $open = ReconciliationException::query()
            ->whereIn('status', ['open', 'investigating'])
            ->count();
        if ($open > 0) {
            throw new DomainException(
                'Cannot close period with open reconciliation exceptions.',
                422,
                'period_has_open_exceptions',
                ['open_exceptions' => [$open]],
            );
        }

        $period->status = 'closed';
        $period->closed_by = $actor->id;
        $period->closed_at = FinanceDate::now();
        $period->close_notes = $notes;
        $period->save();

        $this->audit->record('finance.period.closed', $period, null, [
            'period_key' => $period->period_key,
        ], $actor);

        return $period->fresh();
    }
}
