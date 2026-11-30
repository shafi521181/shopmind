<?php

namespace App\Services\Finance;

use App\Exceptions\DomainException;
use App\Models\CreditNote;
use App\Models\CreditNoteLine;
use App\Models\Invoice;
use App\Models\Receivable;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Support\FinanceDate;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class InvoiceCreditNoteService
{
    public function __construct(
        private readonly AuditLogger $audit,
        private readonly FinanceApprovalService $approvals,
        private readonly PeriodCloseService $periods,
    ) {}

    /**
     * @param  array{
     *   invoice_id: int,
     *   reason?: string|null,
     *   lines: list<array{description: string, quantity?: int, unit_amount_minor: int}>
     * }  $data
     */
    public function createCreditNote(array $data, User $actor): CreditNote
    {
        $invoice = Invoice::query()->findOrFail($data['invoice_id']);
        $this->periods->assertPeriodOpenForDate(FinanceDate::now()->toDateString());

        return DB::transaction(function () use ($invoice, $data, $actor) {
            $total = 0;
            $note = CreditNote::query()->create([
                'credit_note_number' => 'CN-'.now()->format('Ymd').'-'.strtoupper(Str::random(6)),
                'invoice_id' => $invoice->id,
                'order_id' => $invoice->order_id,
                'company_id' => $invoice->company_id,
                'status' => 'draft',
                'currency_code' => $invoice->currency_code,
                'total_amount_minor' => 0,
                'reason' => $data['reason'] ?? null,
                'created_by' => $actor->id,
            ]);

            foreach ($data['lines'] as $line) {
                $qty = (int) ($line['quantity'] ?? 1);
                $unit = (int) $line['unit_amount_minor'];
                $lineTotal = $qty * $unit;
                $total += $lineTotal;
                CreditNoteLine::query()->create([
                    'credit_note_id' => $note->id,
                    'description' => $line['description'],
                    'quantity' => $qty,
                    'unit_amount_minor' => $unit,
                    'line_total_amount_minor' => $lineTotal,
                ]);
            }

            $note->total_amount_minor = $total;
            $note->save();

            $this->approvals->request('credit_note', $note->id, 'issue_credit_note', $actor, [
                'total_amount_minor' => $total,
            ]);

            $this->audit->record('finance.credit_note.created', $note, null, [
                'credit_note_number' => $note->credit_note_number,
            ], $actor);

            return $note->fresh('lines');
        });
    }

    public function issue(CreditNote $note, User $actor): CreditNote
    {
        if ($note->status !== 'draft') {
            throw new DomainException('Only draft credit notes can be issued.', 422, 'credit_note_not_draft');
        }

        $approved = \App\Models\FinanceApproval::query()
            ->where('subject_type', 'credit_note')
            ->where('subject_id', $note->id)
            ->where('action', 'issue_credit_note')
            ->where('status', 'approved')
            ->exists();

        if (! $approved) {
            throw new DomainException('Credit note issue requires approval.', 422, 'credit_note_not_approved');
        }

        return DB::transaction(function () use ($note, $actor) {
            $note->status = 'issued';
            $note->approved_by = $actor->id;
            $note->issued_at = FinanceDate::now();
            $note->save();

            if ($note->invoice_id) {
                $receivable = Receivable::query()->where('invoice_id', $note->invoice_id)->lockForUpdate()->first();
                if ($receivable && in_array($receivable->status, ['open', 'partial'], true)) {
                    $receivable->balance_amount_minor = max(0, (int) $receivable->balance_amount_minor - (int) $note->total_amount_minor);
                    $receivable->status = $receivable->balance_amount_minor === 0 ? 'settled' : 'partial';
                    $receivable->save();
                    $note->status = 'applied';
                    $note->save();
                }
            }

            $this->audit->record('finance.credit_note.issued', $note, null, [
                'total_amount_minor' => $note->total_amount_minor,
            ], $actor);

            return $note->fresh('lines');
        });
    }
}
