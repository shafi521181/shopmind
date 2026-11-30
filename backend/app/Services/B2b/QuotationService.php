<?php

namespace App\Services\B2b;

use App\Exceptions\DomainException;
use App\Models\ProductVariant;
use App\Models\Quotation;
use App\Models\QuotationLine;
use App\Models\Rfq;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class QuotationService
{
    public function __construct(
        private readonly CorporatePricingService $pricing,
        private readonly AuditLogger $audit,
    ) {}

    /**
     * Build a quotation from an RFQ using corporate pricing where applicable.
     *
     * @param  array{
     *     lines?: list<array{rfq_line_id?: int|null, product_variant_id: int, quantity: int, unit_price_amount_minor?: int|null, description?: string|null}>,
     *     notes?: string|null,
     *     valid_until?: string|null
     * }  $data
     */
    public function buildFromRfq(Rfq $rfq, array $data, User $actor): Quotation
    {
        if (in_array($rfq->status, ['closed', 'cancelled'], true)) {
            throw new DomainException('Cannot quote a closed RFQ.', 422, 'rfq_closed');
        }

        $rfq->load(['lines', 'company']);
        $company = $rfq->company;

        return DB::transaction(function () use ($rfq, $company, $data, $actor) {
            $linesInput = $data['lines'] ?? null;
            if ($linesInput === null) {
                $linesInput = [];
                foreach ($rfq->lines as $rfqLine) {
                    if (! $rfqLine->product_variant_id) {
                        continue;
                    }
                    $linesInput[] = [
                        'rfq_line_id' => $rfqLine->id,
                        'product_variant_id' => $rfqLine->product_variant_id,
                        'quantity' => $rfqLine->quantity,
                        'description' => $rfqLine->description,
                    ];
                }
            }

            if ($linesInput === []) {
                throw new DomainException('Quotation requires priced variant lines.', 422, 'quote_lines_required');
            }

            $quote = Quotation::query()->create([
                'quote_number' => 'Q-'.now()->format('Ymd').'-'.strtoupper(Str::random(6)),
                'rfq_id' => $rfq->id,
                'company_id' => $company->id,
                'revision' => 1,
                'status' => 'draft',
                'workflow_status' => 'draft',
                'currency_code' => $company->currency_code ?? 'BDT',
                'total_amount_minor' => 0,
                'valid_until' => $data['valid_until'] ?? now()->addDays((int) config('shopmind.b2b.quote_validity_days', 14)),
                'created_by' => $actor->id,
                'notes' => $data['notes'] ?? null,
            ]);

            $total = $this->syncLines($quote, $company, $linesInput);
            $quote->total_amount_minor = $total;
            $quote->save();

            $rfq->status = 'quoted';
            $rfq->save();

            $this->audit->record('b2b.quotation.created', $quote, null, [
                'quote_number' => $quote->quote_number,
                'revision' => 1,
            ], $actor);

            return $quote->fresh(['lines', 'company', 'rfq']);
        });
    }

    /**
     * Create a revision from an existing quotation (immutable prior revision).
     *
     * @param  array{
     *     lines?: list<array{product_variant_id: int, quantity: int, unit_price_amount_minor?: int|null, description?: string|null}>,
     *     notes?: string|null,
     *     valid_until?: string|null
     * }  $data
     */
    public function revise(Quotation $quotation, array $data, User $actor): Quotation
    {
        if (in_array($quotation->workflow_status, ['accepted'], true) || $quotation->converted_order_id) {
            throw new DomainException('Accepted/converted quotations cannot be revised.', 422, 'quote_locked');
        }

        $quotation->load(['lines', 'company', 'rfq']);

        return DB::transaction(function () use ($quotation, $data, $actor) {
            $rootId = $quotation->parent_quotation_id ?? $quotation->id;
            $maxRev = (int) Quotation::query()
                ->where(function ($q) use ($rootId, $quotation) {
                    $q->where('id', $rootId)
                        ->orWhere('parent_quotation_id', $rootId)
                        ->orWhere('id', $quotation->id);
                })
                ->max('revision');

            $linesInput = $data['lines'] ?? $quotation->lines->map(fn (QuotationLine $l) => [
                'product_variant_id' => $l->product_variant_id,
                'quantity' => $l->quantity,
                'unit_price_amount_minor' => $l->unit_price_amount_minor,
                'description' => $l->description,
                'rfq_line_id' => $l->rfq_line_id,
            ])->all();

            $rev = Quotation::query()->create([
                'quote_number' => $quotation->quote_number.'-R'.($maxRev + 1),
                'rfq_id' => $quotation->rfq_id,
                'company_id' => $quotation->company_id,
                'revision' => $maxRev + 1,
                'parent_quotation_id' => $rootId,
                'status' => 'draft',
                'workflow_status' => 'draft',
                'currency_code' => $quotation->currency_code,
                'total_amount_minor' => 0,
                'valid_until' => $data['valid_until'] ?? $quotation->valid_until,
                'created_by' => $actor->id,
                'notes' => $data['notes'] ?? $quotation->notes,
            ]);

            $total = $this->syncLines($rev, $quotation->company, $linesInput);
            $rev->total_amount_minor = $total;
            $rev->save();

            $quotation->workflow_status = 'rejected';
            $quotation->status = 'rejected';
            $quotation->save();

            $this->audit->record('b2b.quotation.revised', $rev, null, [
                'parent_quotation_id' => $rootId,
                'revision' => $rev->revision,
            ], $actor);

            return $rev->fresh(['lines', 'company']);
        });
    }

    public function submitForApproval(Quotation $quotation, User $actor): Quotation
    {
        if ($quotation->workflow_status !== 'draft') {
            throw new DomainException('Only draft quotations can be submitted.', 422, 'invalid_workflow');
        }
        if ($quotation->lines()->count() < 1) {
            throw new DomainException('Quotation has no lines.', 422, 'quote_empty');
        }

        $quotation->workflow_status = 'pending_approval';
        $quotation->save();

        $this->audit->record('b2b.quotation.submitted', $quotation, null, ['workflow_status' => 'pending_approval'], $actor);

        return $quotation->fresh(['lines']);
    }

    public function approve(Quotation $quotation, User $actor): Quotation
    {
        if ($quotation->workflow_status !== 'pending_approval') {
            throw new DomainException('Quotation is not pending approval.', 422, 'invalid_workflow');
        }

        $quotation->workflow_status = 'approved';
        $quotation->approved_by = $actor->id;
        $quotation->approved_at = now();
        $quotation->save();

        $this->audit->record('b2b.quotation.approved', $quotation, null, [
            'approved_by' => $actor->id,
        ], $actor);

        return $quotation->fresh(['lines', 'approver']);
    }

    public function send(Quotation $quotation, User $actor): Quotation
    {
        $requireApproval = (bool) config('shopmind.b2b.require_quote_approval', true);
        if ($requireApproval && $quotation->workflow_status !== 'approved') {
            throw new DomainException('Quotation must be approved before send.', 422, 'quote_not_approved');
        }
        if (! $requireApproval && ! in_array($quotation->workflow_status, ['draft', 'approved'], true)) {
            throw new DomainException('Quotation cannot be sent.', 422, 'invalid_workflow');
        }

        $quotation->workflow_status = 'sent';
        $quotation->status = 'sent';
        $quotation->sent_at = now();
        $quotation->save();

        $this->audit->record('b2b.quotation.sent', $quotation, null, ['sent_at' => now()->toIso8601String()], $actor);

        return $quotation->fresh(['lines']);
    }

    public function accept(Quotation $quotation, ?User $actor = null): Quotation
    {
        if (! in_array($quotation->workflow_status, ['sent', 'approved'], true)) {
            throw new DomainException('Only sent/approved quotations can be accepted.', 422, 'invalid_workflow');
        }
        if ($quotation->valid_until && $quotation->valid_until->isPast()) {
            throw new DomainException('Quotation has expired.', 422, 'quote_expired');
        }

        $quotation->workflow_status = 'accepted';
        $quotation->status = 'accepted';
        $quotation->accepted_at = now();
        $quotation->save();

        $this->audit->record('b2b.quotation.accepted', $quotation, null, [
            'accepted_at' => now()->toIso8601String(),
        ], $actor);

        return $quotation->fresh(['lines', 'company']);
    }

    /**
     * @param  list<array{rfq_line_id?: int|null, product_variant_id: int, quantity: int, unit_price_amount_minor?: int|null, description?: string|null}>  $linesInput
     */
    private function syncLines(Quotation $quote, $company, array $linesInput): int
    {
        $total = 0;
        foreach ($linesInput as $line) {
            $variant = ProductVariant::query()->findOrFail($line['product_variant_id']);
            $qty = (int) $line['quantity'];
            if ($qty < 1) {
                throw new DomainException('Line quantity must be at least 1.', 422, 'invalid_quantity');
            }

            if (isset($line['unit_price_amount_minor'])) {
                $unit = (int) $line['unit_price_amount_minor'];
                $source = 'manual';
            } else {
                $resolved = $this->pricing->resolveUnitPrice($company, $variant, $qty);
                $unit = $resolved['unit_price_amount_minor'];
                $source = $resolved['pricing_source'];
            }

            $lineTotal = $unit * $qty;
            $total += $lineTotal;

            QuotationLine::query()->create([
                'quotation_id' => $quote->id,
                'rfq_line_id' => $line['rfq_line_id'] ?? null,
                'product_variant_id' => $variant->id,
                'description' => $line['description'] ?? $variant->name,
                'quantity' => $qty,
                'unit_price_amount_minor' => $unit,
                'line_total_amount_minor' => $lineTotal,
                'pricing_source' => $source,
            ]);
        }

        return $total;
    }
}
