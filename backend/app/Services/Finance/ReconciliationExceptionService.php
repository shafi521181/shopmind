<?php

namespace App\Services\Finance;

use App\Exceptions\DomainException;
use App\Models\ReconciliationException;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Str;

class ReconciliationExceptionService
{
    public function __construct(
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @param  array{
     *   source_type: string,
     *   source_id?: int|null,
     *   reason_code: string,
     *   amount_minor?: int,
     *   notes?: string|null,
     *   reconciliation_record_id?: int|null,
     *   assigned_to?: int|null
     * }  $data
     */
    public function open(array $data, ?User $actor = null): ReconciliationException
    {
        $exception = ReconciliationException::query()->create([
            'exception_ref' => 'REX-'.strtoupper(Str::random(10)),
            'reconciliation_record_id' => $data['reconciliation_record_id'] ?? null,
            'source_type' => $data['source_type'],
            'source_id' => $data['source_id'] ?? null,
            'status' => 'open',
            'reason_code' => $data['reason_code'],
            'notes' => $data['notes'] ?? null,
            'amount_minor' => (int) ($data['amount_minor'] ?? 0),
            'currency_code' => config('shopmind.finance.currency_code', 'BDT'),
            'assigned_to' => $data['assigned_to'] ?? $actor?->id,
        ]);

        if ($actor) {
            $this->audit->record('finance.exception.opened', $exception, null, [
                'reason_code' => $exception->reason_code,
            ], $actor);
        }

        return $exception;
    }

    public function resolve(ReconciliationException $exception, string $status, User $actor, ?string $notes = null): ReconciliationException
    {
        if (! in_array($status, ['resolved', 'written_off'], true)) {
            throw new DomainException('Invalid exception resolution status.', 422, 'invalid_exception_status');
        }
        if (! in_array($exception->status, ['open', 'investigating'], true)) {
            throw new DomainException('Exception is not open.', 422, 'exception_closed');
        }

        $exception->status = $status;
        $exception->resolved_by = $actor->id;
        $exception->resolved_at = now();
        if ($notes !== null) {
            $exception->notes = trim(($exception->notes ? $exception->notes."\n" : '').$notes);
        }
        $exception->save();

        $this->audit->record('finance.exception.resolved', $exception, null, [
            'status' => $status,
        ], $actor);

        return $exception->fresh();
    }

    public function investigate(ReconciliationException $exception, User $actor): ReconciliationException
    {
        $exception->status = 'investigating';
        $exception->assigned_to = $actor->id;
        $exception->save();

        return $exception->fresh();
    }
}
