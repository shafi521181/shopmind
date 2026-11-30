<?php

namespace App\Services\Finance;

use App\Exceptions\DomainException;
use App\Models\Receivable;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Services\Finance\CreditLimitService;
use App\Support\FinanceDate;
use Illuminate\Support\Facades\DB;

class ReceivableService
{
    public function __construct(
        private readonly AuditLogger $audit,
        private readonly FinanceApprovalService $approvals,
        private readonly CreditLimitService $credit,
        private readonly PeriodCloseService $periods,
    ) {}

    /**
     * @return array{open_count: int, open_amount_minor: int, partial_count: int, settled_count: int, aging: array<string, int>}
     */
    public function corporateSummary(): array
    {
        $open = Receivable::query()->whereIn('status', ['open', 'partial'])->get();
        $aging = ['current' => 0, '1_30' => 0, '31_60' => 0, '61_plus' => 0];
        $now = FinanceDate::now();

        foreach ($open as $row) {
            $invoice = $row->invoice()->first();
            $due = $invoice?->due_date ? FinanceDate::parse($invoice->due_date->toDateString()) : $now;
            $days = $due->diffInDays($now, false);
            $bal = (int) $row->balance_amount_minor;
            if ($days <= 0) {
                $aging['current'] += $bal;
            } elseif ($days <= 30) {
                $aging['1_30'] += $bal;
            } elseif ($days <= 60) {
                $aging['31_60'] += $bal;
            } else {
                $aging['61_plus'] += $bal;
            }
        }

        return [
            'open_count' => Receivable::query()->where('status', 'open')->count(),
            'partial_count' => Receivable::query()->where('status', 'partial')->count(),
            'settled_count' => Receivable::query()->where('status', 'settled')->count(),
            'open_amount_minor' => (int) Receivable::query()->whereIn('status', ['open', 'partial'])->sum('balance_amount_minor'),
            'aging' => $aging,
            'timezone' => FinanceDate::timezone(),
        ];
    }

    public function recordPayment(Receivable $receivable, int $amountMinor, User $actor): Receivable
    {
        $this->periods->assertPeriodOpenForDate(FinanceDate::now()->toDateString());
        if ($amountMinor < 1) {
            throw new DomainException('Payment amount invalid.', 422, 'invalid_amount');
        }
        if (! in_array($receivable->status, ['open', 'partial'], true)) {
            throw new DomainException('Receivable is not open.', 422, 'receivable_closed');
        }

        return DB::transaction(function () use ($receivable, $amountMinor, $actor) {
            /** @var Receivable $locked */
            $locked = Receivable::query()->whereKey($receivable->id)->lockForUpdate()->firstOrFail();
            $apply = min($amountMinor, (int) $locked->balance_amount_minor);
            $locked->balance_amount_minor -= $apply;
            $locked->status = $locked->balance_amount_minor === 0 ? 'settled' : 'partial';
            $locked->save();

            $invoice = $locked->invoice;
            if ($invoice?->company_id) {
                $company = $invoice->company;
                if ($company) {
                    $this->credit->releaseExposure($company, $apply);
                }
            }

            $this->audit->record('finance.receivable.payment', $locked, null, [
                'amount_minor' => $apply,
            ], $actor);

            return $locked->fresh();
        });
    }

    public function requestWriteOff(Receivable $receivable, User $actor, ?string $notes = null): \App\Models\FinanceApproval
    {
        return $this->approvals->request('receivable', $receivable->id, 'write_off_receivable', $actor, [
            'balance_amount_minor' => $receivable->balance_amount_minor,
        ], $notes);
    }

    public function writeOff(Receivable $receivable, User $actor): Receivable
    {
        if (config('shopmind.finance.require_approval_for_write_off', true)) {
            $ok = \App\Models\FinanceApproval::query()
                ->where('subject_type', 'receivable')
                ->where('subject_id', $receivable->id)
                ->where('action', 'write_off_receivable')
                ->where('status', 'approved')
                ->exists();
            if (! $ok) {
                throw new DomainException('Write-off requires approval.', 422, 'write_off_not_approved');
            }
        }

        $receivable->status = 'written_off';
        $receivable->balance_amount_minor = 0;
        $receivable->save();

        $this->audit->record('finance.receivable.written_off', $receivable, null, [], $actor);

        return $receivable->fresh();
    }
}
