<?php

namespace App\Services\Finance;

use App\Exceptions\DomainException;
use App\Models\Chargeback;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Support\FinanceDate;
use Illuminate\Support\Str;

class ChargebackService
{
    public function __construct(
        private readonly AuditLogger $audit,
        private readonly ReconciliationExceptionService $exceptions,
        private readonly PeriodCloseService $periods,
    ) {}

    /**
     * @param  array{
     *   order_id?: int|null,
     *   payment_transaction_id?: int|null,
     *   provider: string,
     *   provider_case_id?: string|null,
     *   amount_minor: int,
     *   reason_code?: string|null,
     *   meta?: array<string, mixed>
     * }  $data
     */
    public function open(array $data, User $actor): Chargeback
    {
        $this->periods->assertPeriodOpenForDate(FinanceDate::now()->toDateString());

        $chargeback = Chargeback::query()->create([
            'chargeback_ref' => 'CB-'.strtoupper(Str::random(10)),
            'order_id' => $data['order_id'] ?? null,
            'payment_transaction_id' => $data['payment_transaction_id'] ?? null,
            'provider' => $data['provider'],
            'provider_case_id' => $data['provider_case_id'] ?? null,
            'status' => 'opened',
            'amount_minor' => (int) $data['amount_minor'],
            'currency_code' => config('shopmind.finance.currency_code', 'BDT'),
            'reason_code' => $data['reason_code'] ?? null,
            'opened_at' => FinanceDate::now(),
            'meta' => $data['meta'] ?? null,
        ]);

        $this->exceptions->open([
            'source_type' => 'chargeback',
            'source_id' => $chargeback->id,
            'reason_code' => 'chargeback_opened',
            'amount_minor' => $chargeback->amount_minor,
            'notes' => 'Chargeback requires finance review.',
        ], $actor);

        $this->audit->record('finance.chargeback.opened', $chargeback, null, [
            'amount_minor' => $chargeback->amount_minor,
        ], $actor);

        return $chargeback;
    }

    public function resolve(Chargeback $chargeback, string $status, User $actor): Chargeback
    {
        if (! in_array($status, ['won', 'lost', 'accepted'], true)) {
            throw new DomainException('Invalid chargeback status.', 422, 'invalid_chargeback_status');
        }

        $chargeback->status = $status;
        $chargeback->resolved_at = FinanceDate::now();
        $chargeback->save();

        $this->audit->record('finance.chargeback.resolved', $chargeback, null, [
            'status' => $status,
        ], $actor);

        return $chargeback->fresh();
    }
}
