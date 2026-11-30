<?php

namespace App\Services\Finance;

use App\Exceptions\DomainException;
use App\Models\FinanceApproval;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Str;

class FinanceApprovalService
{
    public function __construct(
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @param  array<string, mixed>|null  $payload
     */
    public function request(
        string $subjectType,
        int $subjectId,
        string $action,
        User $actor,
        ?array $payload = null,
        ?string $notes = null,
    ): FinanceApproval {
        $approval = FinanceApproval::query()->create([
            'approval_ref' => 'FAP-'.strtoupper(Str::random(10)),
            'subject_type' => $subjectType,
            'subject_id' => $subjectId,
            'action' => $action,
            'status' => 'pending',
            'requested_by' => $actor->id,
            'notes' => $notes,
            'payload' => $payload,
        ]);

        $this->audit->record('finance.approval.requested', $approval, null, [
            'action' => $action,
        ], $actor);

        return $approval;
    }

    public function decide(FinanceApproval $approval, string $decision, User $actor, ?string $notes = null): FinanceApproval
    {
        if ($approval->status !== 'pending') {
            throw new DomainException('Approval already decided.', 422, 'approval_decided');
        }
        if (! in_array($decision, ['approved', 'rejected'], true)) {
            throw new DomainException('Invalid decision.', 422, 'invalid_decision');
        }

        $approval->status = $decision;
        $approval->decided_by = $actor->id;
        $approval->decided_at = now();
        if ($notes) {
            $approval->notes = trim(($approval->notes ? $approval->notes."\n" : '').$notes);
        }
        $approval->save();

        $this->audit->record('finance.approval.'.$decision, $approval, null, [
            'action' => $approval->action,
        ], $actor);

        return $approval->fresh();
    }
}
