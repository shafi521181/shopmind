<?php

namespace App\Services\B2b;

use App\Exceptions\DomainException;
use App\Models\Company;
use App\Models\Rfq;
use App\Models\RfqLine;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class RfqService
{
    public function __construct(
        private readonly CompanyService $companies,
        private readonly AuditLogger $audit,
    ) {}

    /**
     * @param  array{
     *     company_id: int,
     *     company_contact_id?: int|null,
     *     notes?: string|null,
     *     buyer_po_reference?: string|null,
     *     priority?: string,
     *     lines: list<array{product_id?: int|null, product_variant_id?: int|null, description?: string|null, quantity: int}>
     * }  $data
     */
    public function submit(array $data, ?User $actor = null): Rfq
    {
        $company = Company::query()->findOrFail($data['company_id']);
        $this->companies->assertActive($company);

        if (empty($data['lines'])) {
            throw new DomainException('RFQ requires at least one line.', 422, 'rfq_lines_required');
        }

        return DB::transaction(function () use ($data, $company, $actor) {
            $rfq = Rfq::query()->create([
                'rfq_number' => 'RFQ-'.now()->format('Ymd').'-'.strtoupper(Str::random(6)),
                'company_id' => $company->id,
                'company_contact_id' => $data['company_contact_id'] ?? null,
                'user_id' => $actor?->id,
                'status' => 'submitted',
                'notes' => $data['notes'] ?? null,
                'buyer_po_reference' => $data['buyer_po_reference'] ?? null,
                'priority' => $data['priority'] ?? 'normal',
                'submitted_at' => now(),
            ]);

            foreach ($data['lines'] as $line) {
                if ((int) ($line['quantity'] ?? 0) < 1) {
                    throw new DomainException('RFQ line quantity must be at least 1.', 422, 'invalid_quantity');
                }
                RfqLine::query()->create([
                    'rfq_id' => $rfq->id,
                    'product_id' => $line['product_id'] ?? null,
                    'product_variant_id' => $line['product_variant_id'] ?? null,
                    'description' => $line['description'] ?? null,
                    'quantity' => (int) $line['quantity'],
                ]);
            }

            $this->audit->record('b2b.rfq.submitted', $rfq, null, [
                'rfq_number' => $rfq->rfq_number,
                'buyer_po_reference' => $rfq->buyer_po_reference,
            ], $actor);

            return $rfq->fresh(['lines', 'company', 'contact']);
        });
    }

    public function assign(Rfq $rfq, User $assignee, ?User $actor = null): Rfq
    {
        if (in_array($rfq->status, ['closed', 'cancelled'], true)) {
            throw new DomainException('Closed RFQ cannot be assigned.', 422, 'rfq_closed');
        }

        $rfq->assigned_to = $assignee->id;
        $rfq->assigned_at = now();
        if ($rfq->status === 'submitted') {
            $rfq->status = 'reviewing';
        }
        $rfq->save();

        $this->audit->record('b2b.rfq.assigned', $rfq, null, [
            'assigned_to' => $assignee->id,
        ], $actor);

        return $rfq->fresh(['assignee', 'lines']);
    }
}
