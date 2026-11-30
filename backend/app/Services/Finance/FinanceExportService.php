<?php

namespace App\Services\Finance;

use App\Exceptions\DomainException;
use App\Models\FinanceExportJob;
use App\Models\PaymentSettlement;
use App\Models\Receivable;
use App\Models\Refund;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Services\Payments\Support\PayloadSanitizer;
use App\Support\FinanceDate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class FinanceExportService
{
    public function __construct(
        private readonly AuditLogger $audit,
        private readonly PaymentReportingService $payments,
        private readonly LiabilityReportingService $liabilities,
    ) {}

    /**
     * @param  array<string, mixed>  $filters
     */
    public function queue(string $exportType, array $filters, User $actor): FinanceExportJob
    {
        $allowed = ['payments', 'settlements', 'receivables', 'refunds', 'liabilities', 'analytics'];
        if (! in_array($exportType, $allowed, true)) {
            throw new DomainException('Unsupported export type.', 422, 'invalid_export_type');
        }

        $job = FinanceExportJob::query()->create([
            'export_ref' => 'FEX-'.strtoupper(Str::random(10)),
            'export_type' => $exportType,
            'status' => 'queued',
            'requested_by' => $actor->id,
            'filters' => $filters,
        ]);

        return $this->run($job, $actor);
    }

    public function run(FinanceExportJob $job, User $actor): FinanceExportJob
    {
        $rows = match ($job->export_type) {
            'payments' => [$this->payments->report($job->filters['from'] ?? null, $job->filters['to'] ?? null)],
            'settlements' => PaymentSettlement::query()->latest('id')->limit(500)->get()->map(fn ($s) => [
                'settlement_ref' => $s->settlement_ref,
                'provider' => $s->provider,
                'net_amount_minor' => $s->net_amount_minor,
                'settlement_date' => $s->settlement_date?->toDateString(),
                'bank_reference' => $s->bank_reference,
                // never export full payloads with potential secrets
                'payload' => PayloadSanitizer::sanitize($s->payload ?? []),
            ])->all(),
            'receivables' => Receivable::query()->with('invoice:id,invoice_number,company_id,due_date')->limit(500)->get()->all(),
            'refunds' => Refund::query()->latest('id')->limit(500)->get()->map(fn ($r) => [
                'refund_ref' => $r->refund_ref,
                'order_id' => $r->order_id,
                'amount_minor' => $r->amount_minor,
                'status' => $r->status,
                'provider_payload' => PayloadSanitizer::sanitize($r->provider_payload ?? []),
            ])->all(),
            'liabilities' => [$this->liabilities->snapshot()],
            'analytics' => [['note' => 'Use analytics export endpoint for rollups', 'timezone' => FinanceDate::timezone()]],
            default => [],
        };

        $path = 'finance-exports/'.$job->export_ref.'.json';
        Storage::disk(config('shopmind.finance.export_disk', 'local'))->put(
            $path,
            json_encode([
                'export_ref' => $job->export_ref,
                'export_type' => $job->export_type,
                'generated_at' => FinanceDate::now()->toIso8601String(),
                'timezone' => FinanceDate::timezone(),
                'masking' => 'PAN/CVV-like fields and full bank account numbers removed',
                'rows' => $rows,
            ], JSON_PRETTY_PRINT)
        );

        $job->status = 'ready';
        $job->download_path = $path;
        $job->ready_at = FinanceDate::now();
        $job->result_meta = [
            'row_count' => is_countable($rows) ? count($rows) : 0,
            'masked' => true,
        ];
        $job->save();

        $this->audit->record('finance.export.ready', $job, null, [
            'export_type' => $job->export_type,
        ], $actor);

        return $job->fresh();
    }
}
