<?php

namespace App\Http\Controllers\Api\V1\Payments;

use App\Http\Controllers\Controller;
use App\Models\PaymentAttempt;
use App\Services\Payments\PaymentProviderManager;
use App\Services\Payments\PaymentService;
use App\Services\Payments\PaymentWebhookService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

/**
 * Browser return URLs for gateways.
 * These never alone mark an order paid — SSLCommerz relies on IPN+validation;
 * bKash callbacks trigger server-side execute/query via the webhook service.
 */
class PaymentCallbackController extends Controller
{
    public function __construct(
        private readonly PaymentService $payments,
        private readonly PaymentWebhookService $webhooks,
        private readonly PaymentProviderManager $providers,
    ) {}

    public function sslcommerzSuccess(Request $request): RedirectResponse
    {
        return $this->sslcommerzReturn($request, 'success');
    }

    public function sslcommerzFail(Request $request): RedirectResponse
    {
        return $this->sslcommerzReturn($request, 'fail');
    }

    public function sslcommerzCancel(Request $request): RedirectResponse
    {
        return $this->sslcommerzReturn($request, 'cancel');
    }

    public function bkash(Request $request): RedirectResponse
    {
        $payload = array_merge($request->query(), $request->all());
        $paymentId = (string) ($payload['paymentID'] ?? $payload['paymentId'] ?? '');

        try {
            $this->webhooks->handle('bkash', [], $payload, json_encode($payload) ?: '');
        } catch (\Throwable $e) {
            Log::warning('bkash.callback_processing_failed', [
                'paymentID' => $paymentId,
                'message' => $e->getMessage(),
            ]);
        }

        $attempt = $paymentId !== ''
            ? PaymentAttempt::query()->where('provider_session_id', $paymentId)->first()
            : null;

        return $this->redirectForAttempt($attempt, $request->query('status'));
    }

    private function sslcommerzReturn(Request $request, string $kind): RedirectResponse
    {
        $tranId = (string) ($request->input('tran_id') ?? $request->query('tran_id') ?? '');
        $attempt = $tranId !== ''
            ? PaymentAttempt::query()->where('attempt_ref', $tranId)->first()
            : null;

        // Soft reconcile via provider query API for any browser return.
        // Browser kind alone never marks paid — queryStatus/IPN remain authoritative.
        if ($attempt) {
            try {
                $this->payments->reconcileUnknown($attempt);
            } catch (\Throwable $e) {
                Log::info('sslcommerz.redirect_reconcile_deferred', [
                    'attempt_ref' => $attempt->attempt_ref,
                    'kind' => $kind,
                    'message' => $e->getMessage(),
                ]);
            }
        }

        return $this->redirectForAttempt($attempt, $kind);
    }

    private function redirectForAttempt(?PaymentAttempt $attempt, ?string $hint): RedirectResponse
    {
        $frontend = rtrim((string) config('shopmind.frontend_url'), '/');
        $orderNumber = $attempt?->order?->order_number;

        if ($orderNumber) {
            $status = $attempt?->status ?? $hint ?? 'unknown';

            return redirect()->away(
                $frontend.'/orders/confirmation?order='.urlencode($orderNumber).'&payment='.urlencode((string) $status)
            );
        }

        return redirect()->away($frontend.'/checkout?payment='.urlencode((string) ($hint ?? 'unknown')));
    }
}
