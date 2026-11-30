<?php

namespace App\Http\Controllers\Api\V1\Finance;

use App\Http\Controllers\Controller;
use App\Models\PaymentSettlement;
use App\Models\PaymentTransaction;
use App\Services\Finance\LiabilityReportingService;
use App\Services\Finance\PaymentReportingService;
use App\Services\Finance\ProfitabilityService;
use App\Services\Finance\ReceivableService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FinanceReportController extends Controller
{
    public function __construct(
        private readonly PaymentReportingService $payments,
        private readonly LiabilityReportingService $liabilities,
        private readonly ProfitabilityService $profitability,
        private readonly ReceivableService $receivables,
    ) {}

    public function payments(Request $request): JsonResponse
    {
        $data = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
        ]);

        return ApiResponse::data($this->payments->report($data['from'] ?? null, $data['to'] ?? null));
    }

    public function paymentTransactions(Request $request): JsonResponse
    {
        $query = PaymentTransaction::query()
            ->with(['order:id,order_number,status,payment_status', 'attempt:id,attempt_ref,provider,method_code,status'])
            ->latest('id');
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($q = $request->query('q')) {
            $query->where(function ($b) use ($q): void {
                $b->where('transaction_ref', 'like', '%'.$q.'%')
                    ->orWhere('provider_txn_id', 'like', '%'.$q.'%')
                    ->orWhereHas('order', fn ($o) => $o->where('order_number', 'like', '%'.$q.'%'));
            });
        }
        if ($request->filled('from')) {
            $query->whereDate('created_at', '>=', $request->query('from'));
        }
        if ($request->filled('to')) {
            $query->whereDate('created_at', '<=', $request->query('to'));
        }

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $paginator = $query->paginate($perPage);
        $paginator->through(fn (PaymentTransaction $tx) => $this->maskTransaction($tx));

        return ApiResponse::data($paginator);
    }

    public function showTransaction(PaymentTransaction $paymentTransaction): JsonResponse
    {
        $paymentTransaction->load([
            'order:id,order_number,status,payment_status,currency_code,total_amount_minor',
            'attempt:id,attempt_ref,provider,method_code,status,is_sandbox,attempted_at,finalized_at',
        ]);

        return ApiResponse::data($this->maskTransaction($paymentTransaction));
    }

    public function settlements(Request $request): JsonResponse
    {
        $query = PaymentSettlement::query()->withCount('lines')->latest('id');
        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }
        if ($q = $request->query('q')) {
            $query->where(function ($b) use ($q): void {
                $b->where('provider', 'like', '%'.$q.'%')->orWhere('batch_ref', 'like', '%'.$q.'%');
            });
        }

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);

        return ApiResponse::data($query->paginate($perPage));
    }

    public function showSettlement(PaymentSettlement $paymentSettlement): JsonResponse
    {
        return ApiResponse::data($paymentSettlement->load('lines'));
    }

    public function liabilities(): JsonResponse
    {
        return ApiResponse::data($this->liabilities->snapshot());
    }

    public function profitability(Request $request): JsonResponse
    {
        $data = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
            'channel' => ['nullable', 'string', 'in:all,storefront,b2b,pos'],
        ]);

        return ApiResponse::data($this->profitability->estimate(
            $data['from'] ?? null,
            $data['to'] ?? null,
            $data['channel'] ?? 'all',
        ));
    }

    public function receivables(): JsonResponse
    {
        return ApiResponse::data($this->receivables->corporateSummary());
    }

    /**
     * Never expose raw gateway secrets/tokens/signatures in staff responses.
     *
     * @return array<string, mixed>
     */
    private function maskTransaction(PaymentTransaction $tx): array
    {
        $raw = is_array($tx->raw_provider_payload) ? $tx->raw_provider_payload : [];
        $masked = collect($raw)->reject(function ($value, $key) {
            $k = strtolower((string) $key);

            return str_contains($k, 'secret') || str_contains($k, 'password') || str_contains($k, 'signature') || str_contains($k, 'token');
        })->all();

        $attempt = $tx->relationLoaded('attempt') ? $tx->attempt : null;

        return [
            'id' => $tx->id,
            'transaction_ref' => $tx->transaction_ref,
            'payment_attempt_id' => $tx->payment_attempt_id,
            'order_id' => $tx->order_id,
            'order_number' => $tx->relationLoaded('order') ? $tx->order?->order_number : null,
            'provider' => $attempt?->provider,
            'type' => $tx->type,
            'status' => $tx->status,
            'is_sandbox' => (bool) $tx->is_sandbox,
            'currency_code' => $tx->currency_code,
            'amount_minor' => $tx->amount_minor,
            'provider_txn_id' => $tx->provider_txn_id,
            'posted_at' => optional($tx->posted_at)?->toIso8601String(),
            'created_at' => optional($tx->created_at)?->toIso8601String(),
            'order' => $tx->relationLoaded('order') ? $tx->order : null,
            'attempt' => $attempt,
            'safe_payload' => $masked,
        ];
    }
}
