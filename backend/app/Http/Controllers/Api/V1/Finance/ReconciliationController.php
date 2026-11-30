<?php

namespace App\Http\Controllers\Api\V1\Finance;

use App\Http\Controllers\Controller;
use App\Models\BankStatementImport;
use App\Models\CodRemittance;
use App\Models\PosShift;
use App\Models\ReconciliationException;
use App\Services\Finance\BankReconciliationService;
use App\Services\Finance\CodReconciliationService;
use App\Services\Finance\PosReconciliationReportService;
use App\Services\Finance\ReconciliationExceptionService;
use App\Services\Finance\SettlementImportService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReconciliationController extends Controller
{
    public function __construct(
        private readonly SettlementImportService $settlements,
        private readonly BankReconciliationService $bank,
        private readonly CodReconciliationService $cod,
        private readonly PosReconciliationReportService $pos,
        private readonly ReconciliationExceptionService $exceptions,
    ) {}

    public function importSettlement(Request $request): JsonResponse
    {
        $data = $request->validate([
            'idempotency_key' => ['nullable', 'string', 'max:120'],
            'provider' => ['required', 'string', 'max:64'],
            'settlement_date' => ['required', 'date'],
            'gross_amount_minor' => ['required', 'integer'],
            'fee_amount_minor' => ['nullable', 'integer'],
            'net_amount_minor' => ['required', 'integer'],
            'bank_reference' => ['nullable', 'string', 'max:120'],
            'batch_ref' => ['nullable', 'string', 'max:120'],
            'payload' => ['nullable', 'array'],
            'lines' => ['nullable', 'array'],
            'lines.*.provider_txn_id' => ['nullable', 'string'],
            'lines.*.amount_minor' => ['required_with:lines', 'integer'],
            'lines.*.order_id' => ['nullable', 'integer'],
        ]);

        return ApiResponse::data($this->settlements->import($data, $request->user()), 201);
    }

    public function importBankStatement(Request $request): JsonResponse
    {
        $data = $request->validate([
            'idempotency_key' => ['nullable', 'string', 'max:120'],
            'bank_name' => ['nullable', 'string', 'max:120'],
            'account_number' => ['nullable', 'string', 'max:64'],
            'statement_from' => ['required', 'date'],
            'statement_to' => ['required', 'date'],
            'lines' => ['required', 'array', 'min:1'],
            'lines.*.value_date' => ['required', 'date'],
            'lines.*.description' => ['required', 'string'],
            'lines.*.amount_minor' => ['required', 'integer'],
            'lines.*.bank_txn_ref' => ['nullable', 'string'],
        ]);

        return ApiResponse::data($this->bank->importStatement($data, $request->user()), 201);
    }

    public function matchBank(Request $request, BankStatementImport $import): JsonResponse
    {
        return ApiResponse::data($this->bank->autoMatch($import, $request->user()));
    }

    public function reconcileCod(Request $request, CodRemittance $remittance): JsonResponse
    {
        return ApiResponse::data($this->cod->reconcileRemittance($remittance, $request->user()));
    }

    public function reconcilePosShift(Request $request, PosShift $shift): JsonResponse
    {
        return ApiResponse::data($this->pos->fromShift($shift, $request->user()));
    }

    public function bankImports(): JsonResponse
    {
        return ApiResponse::data(BankStatementImport::query()->withCount('lines')->latest('id')->limit(50)->get());
    }

    public function showBankImport(BankStatementImport $import): JsonResponse
    {
        return ApiResponse::data($import->load('lines'));
    }

    public function codRemittances(): JsonResponse
    {
        return ApiResponse::data(CodRemittance::query()->withCount('items')->latest('id')->limit(50)->get());
    }

    public function showCodRemittance(CodRemittance $remittance): JsonResponse
    {
        return ApiResponse::data($remittance->load('items'));
    }

    public function reconciliationRecords(Request $request): JsonResponse
    {
        $query = \App\Models\ReconciliationRecord::query()->latest('id');
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        return ApiResponse::data($query->paginate(min(max((int) $request->query('per_page', 25), 1), 100)));
    }

    public function exceptions(): JsonResponse
    {
        return ApiResponse::data(
            ReconciliationException::query()->latest('id')->limit(100)->get()
        );
    }

    public function investigate(Request $request, ReconciliationException $exception): JsonResponse
    {
        return ApiResponse::data($this->exceptions->investigate($exception, $request->user()));
    }

    public function resolveException(Request $request, ReconciliationException $exception): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', 'string', 'in:resolved,written_off'],
            'notes' => ['nullable', 'string'],
        ]);

        return ApiResponse::data($this->exceptions->resolve(
            $exception,
            $data['status'],
            $request->user(),
            $data['notes'] ?? null,
        ));
    }
}
