<?php

namespace App\Services\Payments\Providers\SslCommerz;

use App\Enums\PaymentAttemptStatus;
use App\Exceptions\DomainException;
use App\Models\Order;
use App\Models\PaymentAttempt;
use App\Models\Refund;
use App\Services\Payments\Contracts\PaymentProvider;
use App\Services\Payments\Support\PayloadSanitizer;
use App\Support\Money;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

/**
 * SSLCommerz EasyCheckout v4 adapter (developer.sslcommerz.com/doc/v4).
 * Capture requires IPN/validation — browser redirects never alone mark paid.
 */
class SslCommerzPaymentProvider implements PaymentProvider
{
    public function __construct(
        private readonly SslCommerzClient $client,
    ) {}

    public function code(): string
    {
        return 'sslcommerz';
    }

    public function isSandbox(): bool
    {
        return (bool) config('shopmind.payments.sslcommerz.sandbox', true);
    }

    public function initiate(Order $order, PaymentAttempt $attempt, array $options = []): array
    {
        $this->assertConfigured();

        $api = rtrim((string) config('app.url'), '/').'/api/v1';
        $frontend = rtrim((string) config('shopmind.frontend_url'), '/');
        $address = is_array($order->shipping_address_snapshot) ? $order->shipping_address_snapshot : [];

        $fields = [
            'store_id' => config('shopmind.payments.sslcommerz.store_id'),
            'store_passwd' => config('shopmind.payments.sslcommerz.store_password'),
            'total_amount' => Money::toMajor((int) $attempt->amount_minor),
            'currency' => $attempt->currency_code ?: 'BDT',
            'tran_id' => $attempt->attempt_ref,
            'success_url' => $api.'/payments/callbacks/sslcommerz/success',
            'fail_url' => $api.'/payments/callbacks/sslcommerz/fail',
            'cancel_url' => $api.'/payments/callbacks/sslcommerz/cancel',
            'ipn_url' => $api.'/webhooks/payments/sslcommerz',
            'cus_name' => (string) ($address['name'] ?? $order->guest_email ?? 'Customer'),
            'cus_email' => (string) ($order->guest_email ?? $order->user?->email ?? 'noreply@shopmind.local'),
            'cus_add1' => (string) ($address['line1'] ?? 'N/A'),
            'cus_city' => (string) ($address['district'] ?? $address['city'] ?? 'Dhaka'),
            'cus_country' => (string) ($address['country'] ?? 'Bangladesh'),
            'cus_phone' => (string) ($address['phone'] ?? '01700000000'),
            'shipping_method' => 'NO',
            'num_of_item' => max(1, (int) $order->items()->sum('quantity')),
            'product_name' => 'ShopMind Order '.$order->order_number,
            'product_category' => 'general',
            'product_profile' => 'general',
            'value_a' => $attempt->attempt_ref,
            'value_b' => $order->order_number,
        ];

        $response = $this->client->initiateSession($fields);
        $gatewayUrl = $response['GatewayPageURL'] ?? null;
        $sessionKey = $response['sessionkey'] ?? ($response['session_key'] ?? null);

        if (! is_string($gatewayUrl) || $gatewayUrl === '') {
            Log::warning('sslcommerz.initiate_missing_gateway', [
                'attempt_ref' => $attempt->attempt_ref,
                'status' => $response['status'] ?? null,
                'failedreason' => $response['failedreason'] ?? null,
            ]);
            throw new DomainException(
                (string) ($response['failedreason'] ?? 'SSLCommerz did not return a GatewayPageURL.'),
                502,
                'sslcommerz_no_gateway',
            );
        }

        return [
            'provider_session_id' => is_string($sessionKey) ? $sessionKey : ('sslcz_'.$attempt->attempt_ref),
            'redirect_url' => $gatewayUrl,
            'status' => PaymentAttemptStatus::RequiresAction->value,
            'payload' => PayloadSanitizer::sanitize([
                'provider' => 'sslcommerz',
                'is_sandbox' => $this->isSandbox(),
                'tran_id' => $attempt->attempt_ref,
                'sessionkey' => $sessionKey,
                'status' => $response['status'] ?? null,
                'frontend_return' => $frontend.'/orders/confirmation?order='.$order->order_number,
            ]),
        ];
    }

    public function verifyWebhookSignature(array $headers, array $payload, string $rawBody): bool
    {
        // Official SSLCommerz IPN hash verify (same algorithm as their PHP library).
        $verifySign = (string) ($payload['verify_sign'] ?? '');
        $verifyKey = (string) ($payload['verify_key'] ?? '');
        if ($verifySign === '' || $verifyKey === '') {
            return false;
        }

        $password = (string) config('shopmind.payments.sslcommerz.store_password');
        if ($password === '') {
            return false;
        }

        $keys = array_filter(array_map('trim', explode(',', $verifyKey)));
        $data = [];
        foreach ($keys as $key) {
            if (array_key_exists($key, $payload)) {
                $data[$key] = $payload[$key];
            }
        }
        $data['store_passwd'] = md5($password);
        ksort($data);
        $hashString = rtrim(implode('/', array_map(static fn ($v) => (string) $v, $data)), '/');

        return hash_equals($verifySign, md5($hashString));
    }

    public function parseWebhook(array $payload): array
    {
        $statusRaw = strtoupper((string) ($payload['status'] ?? ''));
        $tranId = (string) ($payload['tran_id'] ?? $payload['value_a'] ?? '');
        $valId = (string) ($payload['val_id'] ?? '');
        $amountMajor = $payload['currency_amount'] ?? $payload['amount'] ?? null;
        $currency = (string) ($payload['currency_type'] ?? $payload['currency'] ?? 'BDT');

        // Authoritative validation for successful IPNs.
        if (in_array($statusRaw, ['VALID', 'VALIDATED'], true) && $valId !== '') {
            $validated = $this->client->validateOrder($valId);
            $validatedStatus = strtoupper((string) ($validated['status'] ?? ''));
            if (! in_array($validatedStatus, ['VALID', 'VALIDATED'], true)) {
                $statusRaw = $validatedStatus !== '' ? $validatedStatus : 'FAILED';
            } else {
                $statusRaw = 'VALID';
                $amountMajor = $validated['currency_amount'] ?? $validated['amount'] ?? $amountMajor;
                $currency = (string) ($validated['currency_type'] ?? $validated['currency'] ?? $currency);
                $payload = array_merge($payload, [
                    'bank_tran_id' => $validated['bank_tran_id'] ?? ($payload['bank_tran_id'] ?? null),
                    'validation_status' => $validatedStatus,
                ]);
            }
        }

        $status = match ($statusRaw) {
            'VALID', 'VALIDATED' => PaymentAttemptStatus::Captured->value,
            'FAILED' => PaymentAttemptStatus::Failed->value,
            'CANCELLED', 'CANCELED', 'UNATTEMPTED' => PaymentAttemptStatus::Cancelled->value,
            'EXPIRED' => PaymentAttemptStatus::Failed->value,
            default => PaymentAttemptStatus::Unknown->value,
        };

        $amountMinor = null;
        if ($amountMajor !== null && $amountMajor !== '') {
            $amountMinor = Money::toMinor((string) $amountMajor);
        }

        return [
            'attempt_ref' => $tranId !== '' ? $tranId : null,
            'provider_event_id' => $valId !== '' ? $valId : ('sslcz_'.Str::uuid()),
            'status' => $status,
            'provider_txn_id' => (string) ($payload['bank_tran_id'] ?? $payload['tran_id'] ?? null) ?: null,
            'amount_minor' => $amountMinor,
            'currency_code' => $currency,
            'sanitized_payload' => PayloadSanitizer::sanitize([
                'status' => $statusRaw,
                'tran_id' => $tranId,
                'val_id' => $valId,
                'bank_tran_id' => $payload['bank_tran_id'] ?? null,
                'amount' => $amountMajor,
                'currency' => $currency,
                'card_type' => $payload['card_type'] ?? null,
                'risk_level' => $payload['risk_level'] ?? null,
            ]),
        ];
    }

    public function queryStatus(PaymentAttempt $attempt): array
    {
        $this->assertConfigured();
        $result = $this->client->queryByTranId($attempt->attempt_ref);
        $element = $result;
        if (isset($result['no_of_trans_found']) && isset($result['element'][0]) && is_array($result['element'][0])) {
            $element = $result['element'][0];
        }

        $statusRaw = strtoupper((string) ($element['status'] ?? ''));
        $status = match ($statusRaw) {
            'VALID', 'VALIDATED' => PaymentAttemptStatus::Captured->value,
            'FAILED' => PaymentAttemptStatus::Failed->value,
            'CANCELLED', 'CANCELED' => PaymentAttemptStatus::Cancelled->value,
            'EXPIRED' => PaymentAttemptStatus::Failed->value,
            default => PaymentAttemptStatus::Unknown->value,
        };

        return [
            'status' => $status,
            'provider_txn_id' => (string) ($element['bank_tran_id'] ?? $element['tran_id'] ?? null) ?: null,
            'sanitized_payload' => PayloadSanitizer::sanitize([
                'query_status' => $statusRaw,
                'tran_id' => $attempt->attempt_ref,
                'bank_tran_id' => $element['bank_tran_id'] ?? null,
                'amount' => $element['amount'] ?? null,
                'currency' => $element['currency'] ?? null,
            ]),
        ];
    }

    public function refund(PaymentAttempt $attempt, Refund $refund): array
    {
        $this->assertConfigured();
        $bankTranId = (string) ($attempt->provider_payload['bank_tran_id'] ?? '');
        if ($bankTranId === '') {
            throw new DomainException('Missing bank_tran_id for SSLCommerz refund.', 422, 'sslcommerz_missing_bank_tran');
        }

        $response = $this->client->refund(
            $bankTranId,
            $refund->refund_ref,
            Money::toMajor((int) $refund->amount_minor),
            'Order refund '.$refund->refund_ref,
        );

        $status = strtolower((string) ($response['status'] ?? 'failed'));
        $ok = in_array($status, ['success', 'processing', 'refunded'], true);

        return [
            'provider_refund_id' => (string) ($response['refund_ref_id'] ?? $refund->refund_ref),
            'status' => $ok ? 'posted' : 'failed',
            'sanitized_payload' => PayloadSanitizer::sanitize([
                'status' => $status,
                'refund_ref_id' => $response['refund_ref_id'] ?? null,
                'errorReason' => $response['errorReason'] ?? null,
                'APIConnect' => $response['APIConnect'] ?? null,
            ]),
        ];
    }

    private function assertConfigured(): void
    {
        if (! (bool) config('shopmind.payments.sslcommerz.enabled')
            || ! filled(config('shopmind.payments.sslcommerz.store_id'))
            || ! filled(config('shopmind.payments.sslcommerz.store_password'))) {
            throw new DomainException(
                'SSLCommerz is not configured.',
                503,
                'payment_provider_unavailable',
            );
        }
    }
}
