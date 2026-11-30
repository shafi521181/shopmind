<?php

namespace App\Http\Controllers\Api\V1\Payments;

use App\Exceptions\DomainException;
use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\PaymentAttempt;
use App\Services\Payments\PaymentProviderManager;
use App\Services\Payments\PaymentService;
use App\Services\Payments\PaymentSettingsService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PaymentController extends Controller
{
    public function __construct(
        private readonly PaymentService $payments,
        private readonly PaymentProviderManager $providers,
        private readonly PaymentSettingsService $paymentSettings,
    ) {}

    public function methods(): JsonResponse
    {
        $default = (string) config('shopmind.payments.default_provider', 'sandbox');
        $sslReady = $this->providers->isConfigured('sslcommerz');
        $bkashReady = $this->providers->isConfigured('bkash');

        return ApiResponse::data([
            'default_provider' => $default,
            'sandbox_default' => $default === 'sandbox',
            'methods' => [
                [
                    'code' => 'cod',
                    'label' => 'Cash on Delivery',
                    'type' => 'offline',
                    'available' => $this->paymentSettings->isMethodEnabled('cod'),
                    'uses_sandbox' => false,
                ],
                [
                    'code' => 'sslcommerz',
                    'label' => 'Card / SSLCommerz',
                    'type' => 'online',
                    'available' => $this->paymentSettings->isMethodEnabled('sslcommerz') && $sslReady,
                    'provider_configured' => $sslReady,
                    'uses_sandbox' => (bool) config('shopmind.payments.sslcommerz.sandbox', true) || (! $sslReady && $default === 'sandbox'),
                ],
                [
                    'code' => 'bkash',
                    'label' => 'bKash',
                    'type' => 'online',
                    'available' => $this->paymentSettings->isMethodEnabled('bkash') && $bkashReady,
                    'provider_configured' => $bkashReady,
                    'uses_sandbox' => (bool) config('shopmind.payments.bkash.sandbox', true) || (! $bkashReady && $default === 'sandbox'),
                ],
            ],
        ]);
    }

    public function initiate(Request $request, string $orderNumber): JsonResponse
    {
        $data = $request->validate([
            'provider' => ['nullable', 'string', 'in:sandbox,sslcommerz,bkash'],
            'idempotency_key' => ['nullable', 'string', 'max:128'],
            'simulate' => ['nullable', 'string', 'in:success,fail,pending,cancel,unknown'],
            'guest_access_token' => ['nullable', 'string', 'max:128'],
        ]);

        $order = Order::query()->where('order_number', $orderNumber)->firstOrFail();
        $this->authorizePaymentActor($request, $order, $data['guest_access_token'] ?? null);

        $attempt = $this->payments->initiateOnline(
            $order,
            $data['provider'] ?? null,
            $request->user(),
            [
                'idempotency_key' => $data['idempotency_key'] ?? null,
                'simulate' => $data['simulate'] ?? 'success',
            ],
        );

        return ApiResponse::data([
            'attempt_ref' => $attempt->attempt_ref,
            'provider' => $attempt->provider,
            'status' => $attempt->status,
            'is_sandbox' => $attempt->is_sandbox,
            'redirect_url' => $attempt->redirect_url,
            'mode_label' => $attempt->is_sandbox
                ? config('shopmind.payments.sandbox.mode_label')
                : 'live',
            'warning' => $attempt->is_sandbox
                ? 'This is a sandbox payment — not a real charge.'
                : null,
        ], 201);
    }

    public function completeSandbox(Request $request, string $attemptRef): JsonResponse
    {
        $data = $request->validate([
            'result' => ['required', 'string', 'in:success,fail,cancel,pending'],
            'guest_access_token' => ['nullable', 'string', 'max:128'],
        ]);

        $attempt = PaymentAttempt::query()->where('attempt_ref', $attemptRef)->firstOrFail();
        $order = Order::query()->whereKey($attempt->order_id)->firstOrFail();
        $this->authorizePaymentActor($request, $order, $data['guest_access_token'] ?? null);

        $attempt = $this->payments->completeSandbox($attempt, $data['result'], $request->user());

        return ApiResponse::data([
            'attempt_ref' => $attempt->attempt_ref,
            'status' => $attempt->status,
            'payment_status' => $order->fresh()->payment_status instanceof \BackedEnum
                ? $order->fresh()->payment_status->value
                : $order->fresh()->payment_status,
            'is_sandbox' => true,
            'warning' => 'Sandbox completion only — not a real charge. Live gateways still require verified IPN/execute.',
        ]);
    }

    public function reconcile(Request $request, PaymentAttempt $attempt): JsonResponse
    {
        $attempt = $this->payments->reconcileUnknown($attempt, $request->user());

        return ApiResponse::data($attempt->load('transactions'));
    }

    private function authorizePaymentActor(Request $request, Order $order, ?string $guestToken): void
    {
        $actor = $request->user();
        if ($actor?->isCustomer()) {
            if ((int) $order->user_id !== (int) $actor->id) {
                throw new DomainException('Order not found.', 404, 'not_found');
            }

            return;
        }

        if ($actor?->isStaff()) {
            return;
        }

        $token = is_string($guestToken) ? trim($guestToken) : '';
        if ($token === '' || $order->user_id !== null) {
            throw new DomainException('Authentication required to initiate payment.', 401, 'unauthenticated');
        }

        $hash = (string) ($order->guest_access_token_hash ?? '');
        $expires = $order->guest_access_token_expires_at;
        if ($hash === '' || ($expires && $expires->isPast())) {
            throw new DomainException('Guest payment token is missing or expired.', 401, 'guest_token_invalid');
        }

        $digest = hash('sha256', $token);
        if (strlen($digest) !== strlen($hash) || ! hash_equals($hash, $digest)) {
            throw new DomainException('Guest payment token is invalid.', 401, 'guest_token_invalid');
        }
    }
}
