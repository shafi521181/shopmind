<?php

namespace App\Http\Controllers\Api\V1\Finance;

use App\Http\Controllers\Controller;
use App\Models\Chargeback;
use App\Models\CreditNote;
use App\Models\FinanceApproval;
use App\Models\FinanceExportJob;
use App\Models\FinancePeriod;
use App\Models\Order;
use App\Models\Receivable;
use App\Services\Finance\ChargebackService;
use App\Services\Finance\FinanceApprovalService;
use App\Services\Finance\FinanceExportService;
use App\Services\Finance\InvoiceCreditNoteService;
use App\Services\Finance\PeriodCloseService;
use App\Services\Finance\ReceivableService;
use App\Services\Returns\RefundService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class FinanceOpsController extends Controller
{
    public function __construct(
        private readonly InvoiceCreditNoteService $creditNotes,
        private readonly ReceivableService $receivables,
        private readonly ChargebackService $chargebacks,
        private readonly FinanceApprovalService $approvals,
        private readonly PeriodCloseService $periods,
        private readonly FinanceExportService $exports,
        private readonly RefundService $refunds,
    ) {}

    public function createCreditNote(Request $request): JsonResponse
    {
        $data = $request->validate([
            'invoice_id' => ['required', 'integer', 'exists:invoices,id'],
            'reason' => ['nullable', 'string'],
            'lines' => ['required', 'array', 'min:1'],
            'lines.*.description' => ['required', 'string'],
            'lines.*.quantity' => ['nullable', 'integer', 'min:1'],
            'lines.*.unit_amount_minor' => ['required', 'integer', 'min:0'],
        ]);

        return ApiResponse::data($this->creditNotes->createCreditNote($data, $request->user()), 201);
    }

    public function issueCreditNote(Request $request, CreditNote $creditNote): JsonResponse
    {
        return ApiResponse::data($this->creditNotes->issue($creditNote, $request->user()));
    }

    public function receivablePayment(Request $request, Receivable $receivable): JsonResponse
    {
        $data = $request->validate([
            'amount_minor' => ['required', 'integer', 'min:1'],
        ]);

        return ApiResponse::data($this->receivables->recordPayment($receivable, (int) $data['amount_minor'], $request->user()));
    }

    public function requestWriteOff(Request $request, Receivable $receivable): JsonResponse
    {
        $data = $request->validate(['notes' => ['nullable', 'string']]);

        return ApiResponse::data($this->receivables->requestWriteOff($receivable, $request->user(), $data['notes'] ?? null), 201);
    }

    public function writeOff(Request $request, Receivable $receivable): JsonResponse
    {
        return ApiResponse::data($this->receivables->writeOff($receivable, $request->user()));
    }

    public function openChargeback(Request $request): JsonResponse
    {
        $data = $request->validate([
            'order_id' => ['nullable', 'integer', 'exists:orders,id'],
            'payment_transaction_id' => ['nullable', 'integer', 'exists:payment_transactions,id'],
            'provider' => ['required', 'string', 'max:64'],
            'provider_case_id' => ['nullable', 'string', 'max:120'],
            'amount_minor' => ['required', 'integer', 'min:1'],
            'reason_code' => ['nullable', 'string'],
            'meta' => ['nullable', 'array'],
        ]);

        return ApiResponse::data($this->chargebacks->open($data, $request->user()), 201);
    }

    public function resolveChargeback(Request $request, Chargeback $chargeback): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'string', 'in:won,lost,accepted'],
        ]);

        return ApiResponse::data($this->chargebacks->resolve($chargeback, $data['status'], $request->user()));
    }

    public function listCreditNotes(Request $request): JsonResponse
    {
        $query = CreditNote::query()->with('invoice:id,invoice_number')->latest('id');
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);

        return ApiResponse::data($query->paginate($perPage));
    }

    public function listReceivables(Request $request): JsonResponse
    {
        $query = Receivable::query()->with('invoice:id,invoice_number')->latest('id');
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);

        return ApiResponse::data($query->paginate($perPage));
    }

    public function listChargebacks(Request $request): JsonResponse
    {
        $query = Chargeback::query()->with('order:id,order_number')->latest('id');
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);

        return ApiResponse::data($query->paginate($perPage));
    }

    public function showChargeback(Chargeback $chargeback): JsonResponse
    {
        return ApiResponse::data($chargeback->load('order:id,order_number,status,payment_status'));
    }

    public function listInvoices(Request $request): JsonResponse
    {
        $query = \App\Models\Invoice::query()->with('order:id,order_number')->latest('id');
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($q = $request->query('q')) {
            $query->where('invoice_number', 'like', '%'.$q.'%');
        }

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);

        return ApiResponse::data($query->paginate($perPage));
    }

    public function showInvoice(\App\Models\Invoice $invoice): JsonResponse
    {
        return ApiResponse::data($invoice->load(['lines', 'order:id,order_number,status,payment_status', 'receivable']));
    }

    public function listPeriods(): JsonResponse
    {
        return ApiResponse::data(FinancePeriod::query()->latest('id')->limit(50)->get());
    }

    public function listExports(): JsonResponse
    {
        return ApiResponse::data(FinanceExportJob::query()->latest('id')->limit(50)->get());
    }

    public function listRefunds(Request $request): JsonResponse
    {
        $query = \App\Models\Refund::query()->with(['order:id,order_number', 'paymentTransaction:id,transaction_ref'])->latest('id');
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($q = $request->query('q')) {
            $query->where('refund_ref', 'like', '%'.$q.'%');
        }

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);

        return ApiResponse::data($query->paginate($perPage));
    }

    public function showRefund(\App\Models\Refund $refund): JsonResponse
    {
        $refund->load([
            'order:id,order_number,status,payment_status',
            'productReturn:id,return_number,status',
            'paymentTransaction:id,transaction_ref,provider_txn_id,status,amount_minor',
        ]);

        return ApiResponse::data($refund);
    }

    /**
     * Authorized staff refund initiation — reuses RefundService guards
     * (idempotency, over-refund, captured attempt). Never marks an order paid.
     */
    public function initiateOrderRefund(Request $request, string $orderNumber): JsonResponse
    {
        $data = $request->validate([
            'amount_minor' => ['required', 'integer', 'min:1'],
            'idempotency_key' => ['required', 'string', 'max:128'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $order = Order::query()->where('order_number', $orderNumber)->firstOrFail();

        $refund = $this->refunds->execute(
            $order,
            (int) $data['amount_minor'],
            null,
            $request->user(),
            $data['idempotency_key'],
        );

        return ApiResponse::data($refund->load([
            'order:id,order_number,status,payment_status',
            'paymentTransaction:id,transaction_ref,provider_txn_id,status,amount_minor',
        ]), 201);
    }

    public function listApprovals(Request $request): JsonResponse
    {
        $data = $request->validate([
            'status' => ['nullable', 'string', 'in:pending,approved,rejected'],
        ]);

        $query = FinanceApproval::query()->latest('id')->limit(50);
        if (! empty($data['status'])) {
            $query->where('status', $data['status']);
        }

        return ApiResponse::data($query->get());
    }

    public function decideApproval(Request $request, FinanceApproval $approval): JsonResponse
    {
        $data = $request->validate([
            'decision' => ['required', 'string', 'in:approved,rejected'],
            'notes' => ['nullable', 'string'],
        ]);

        return ApiResponse::data($this->approvals->decide($approval, $data['decision'], $request->user(), $data['notes'] ?? null));
    }

    public function requestPeriodClose(Request $request): JsonResponse
    {
        $data = $request->validate([
            'period_key' => ['required', 'string', 'regex:/^\d{4}-\d{2}$/'],
            'notes' => ['nullable', 'string'],
        ]);

        return ApiResponse::data($this->periods->requestClose($data['period_key'], $request->user(), $data['notes'] ?? null), 201);
    }

    public function closePeriod(Request $request, FinancePeriod $period): JsonResponse
    {
        $data = $request->validate(['notes' => ['nullable', 'string']]);

        return ApiResponse::data($this->periods->close($period, $request->user(), $data['notes'] ?? null));
    }

    public function export(Request $request): JsonResponse
    {
        $data = $request->validate([
            'export_type' => ['required', 'string', 'in:payments,settlements,receivables,refunds,liabilities,analytics'],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
        ]);

        $job = $this->exports->queue($data['export_type'], $data, $request->user());

        return ApiResponse::data($job, 201);
    }

    public function showExport(FinanceExportJob $export): JsonResponse
    {
        $payload = [
            'job' => $export,
            'download_available' => $export->status === 'ready',
        ];
        if ($export->status === 'ready' && $export->download_path) {
            $payload['content'] = json_decode(
                Storage::disk(config('shopmind.finance.export_disk', 'local'))->get($export->download_path),
                true
            );
        }

        return ApiResponse::data($payload);
    }
}
