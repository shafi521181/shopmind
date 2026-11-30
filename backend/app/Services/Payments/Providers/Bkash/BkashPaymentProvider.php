<?php

namespace App\Services\Payments\Providers\Bkash;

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
 * bKash Tokenized Checkout (mode 0001) — grant → create → customer auth → execute → query.
 * Browser callback alone never marks paid; execute/query is authoritative.
 */
class BkashPaymentProvider implements PaymentProvider
{
    public function __construct(
        private readonly BkashClient $client,
    ) {}

    public function code(): string
    {
        return 'bkash';
    }

    public function isSandbox(): bool
    {
        return (bool) config('shopmind.payments.bkash.sandbox', true);
    }

    public function initiate(Order $order, PaymentAttempt $attempt, array $options = []): array
    {
        $this->assertConfigured();

        $callback = rtrim((string) config('app.url'), '/').'/api/v1/payments/callbacks/bkash';
        $amount = Money::toMajor((int) $attempt->amount_minor);
        $address = is_array($order->shipping_address_snapshot) ? $order->shipping_address_snapshot : [];

        // create_mode defaults to 0001; merchant docs may require 0011 — readiness marks this UNVERIFIED.
        $createMode = (string) config('shopmind.payments.bkash.create_mode', '0001');

        $response = $this->client->createPayment([
            'mode' => $createMode !== '' ? $createMode : '0001',
            'payerReference' => (string) ($address['phone'] ?? $order->guest_email ?? $attempt->attempt_ref),
            'callbackURL' => $callback,
            'amount' => $amount,
            'currency' => $attempt->currency_code ?: 'BDT',
            'intent' => 'sale',
            'merchantInvoiceNumber' => $attempt->attempt_ref,
        ]);

        $paymentId = (string) ($response['paymentID'] ?? '');
        $bkashUrl = (string) ($response['bkashURL'] ?? $response['bkashUrl'] ?? '');
        if ($paymentId === '' || $bkashUrl === '') {
            Log::warning('bkash.create_missing_fields', [
                'attempt_ref' => $attempt->attempt_ref,
                'statusCode' => $response['statusCode'] ?? null,
                'statusMessage' => $response['statusMessage'] ?? null,
            ]);
            throw new DomainException(
                (string) ($response['statusMessage'] ?? 'bKash create payment failed.'),
                502,
                'bkash_create_failed',
            );
        }

        return [
            'provider_session_id' => $paymentId,
            'redirect_url' => $bkashUrl,
            'status' => PaymentAttemptStatus::RequiresAction->value,
            'payload' => PayloadSanitizer::sanitize([
                'provider' => 'bkash',
                'is_sandbox' => $this->isSandbox(),
                'paymentID' => $paymentId,
                'merchantInvoiceNumber' => $attempt->attempt_ref,
                'amount' => $amount,
                'currency' => $attempt->currency_code ?: 'BDT',
                'statusCode' => $response['statusCode'] ?? null,
            ]),
        ];
    }

    public function verifyWebhookSignature(array $headers, array $payload, string $rawBody): bool
    {
        // Optional shared secret (merchant-configured). When unset, require paymentID presence;
        // authoritative verification happens via execute/query in parseWebhook.
        $secret = (string) config('shopmind.payments.bkash.webhook_secret', '');
        if ($secret !== '') {
            $provided = $headers['X-Bkash-Signature']
                ?? $headers['x-bkash-signature']
                ?? ($payload['signature'] ?? null);
            if (! is_string($provided) || $provided === '') {
                return false;
            }
            $expected = hash_hmac('sha256', $rawBody !== '' ? $rawBody : json_encode($payload), $secret);

            return hash_equals($expected, $provided);
        }

        $paymentId = (string) ($payload['paymentID'] ?? $payload['paymentId'] ?? '');

        return $paymentId !== '';
    }

    public function parseWebhook(array $payload): array
    {
        $paymentId = (string) ($payload['paymentID'] ?? $payload['paymentId'] ?? '');
        $callbackStatus = strtolower((string) ($payload['status'] ?? $payload['paymentStatus'] ?? ''));

        if (in_array($callbackStatus, ['cancel', 'cancelled', 'canceled', 'failure', 'failed', 'abort'], true)) {
            return [
                'attempt_ref' => $this->attemptRefForPaymentId($paymentId),
                'provider_event_id' => $paymentId !== '' ? $paymentId.':'.$callbackStatus : ('bkash_'.Str::uuid()),
                'status' => str_contains($callbackStatus, 'cancel')
                    ? PaymentAttemptStatus::Cancelled->value
                    : PaymentAttemptStatus::Failed->value,
                'provider_txn_id' => null,
                'amount_minor' => null,
                'currency_code' => 'BDT',
                'sanitized_payload' => PayloadSanitizer::sanitize([
                    'paymentID' => $paymentId,
                    'callback_status' => $callbackStatus,
                ]),
            ];
        }

        if ($paymentId === '') {
            throw new DomainException('bKash callback missing paymentID.', 422, 'bkash_missing_payment_id');
        }

        // Authoritative finalize — execute once, then query if needed.
        $executed = [];
        try {
            $executed = $this->client->executePayment($paymentId);
        } catch (\Throwable $e) {
            Log::warning('bkash.execute_failed_querying', [
                'paymentID' => $paymentId,
                'message' => $e->getMessage(),
            ]);
            $executed = $this->client->queryPayment($paymentId);
        }

        $txStatus = (string) ($executed['transactionStatus'] ?? $executed['status'] ?? '');
        $amountMajor = $executed['amount'] ?? null;
        $currency = (string) ($executed['currency'] ?? 'BDT');
        $invoice = (string) ($executed['merchantInvoiceNumber'] ?? '');
        $trxId = (string) ($executed['trxID'] ?? $executed['trxId'] ?? '');

        $status = match (strtolower($txStatus)) {
            'completed' => PaymentAttemptStatus::Captured->value,
            'initiated' => PaymentAttemptStatus::Pending->value,
            'failed' => PaymentAttemptStatus::Failed->value,
            'cancelled', 'canceled' => PaymentAttemptStatus::Cancelled->value,
            default => PaymentAttemptStatus::Unknown->value,
        };

        // If execute returned ambiguous, query payment status API.
        if ($status === PaymentAttemptStatus::Unknown->value || $status === PaymentAttemptStatus::Pending->value) {
            $queried = $this->client->queryPayment($paymentId);
            $qStatus = strtolower((string) ($queried['transactionStatus'] ?? ''));
            if ($qStatus === 'completed') {
                $status = PaymentAttemptStatus::Captured->value;
                $trxId = (string) ($queried['trxID'] ?? $queried['trxId'] ?? $trxId);
                $amountMajor = $queried['amount'] ?? $amountMajor;
                $executed = array_merge($executed, $queried);
            } elseif ($qStatus === 'initiated') {
                $status = PaymentAttemptStatus::Pending->value;
            }
        }

        return [
            'attempt_ref' => $invoice !== '' ? $invoice : $this->attemptRefForPaymentId($paymentId),
            'provider_event_id' => $paymentId.($trxId !== '' ? ':'.$trxId : ''),
            'status' => $status,
            'provider_txn_id' => $trxId !== '' ? $trxId : $paymentId,
            'amount_minor' => $amountMajor !== null ? Money::toMinor((string) $amountMajor) : null,
            'currency_code' => $currency,
            'sanitized_payload' => PayloadSanitizer::sanitize([
                'paymentID' => $paymentId,
                'trxID' => $trxId,
                'transactionStatus' => $txStatus,
                'amount' => $amountMajor,
                'currency' => $currency,
                'merchantInvoiceNumber' => $invoice,
                'customerMsisdn' => $executed['customerMsisdn'] ?? null,
            ]),
        ];
    }

    public function queryStatus(PaymentAttempt $attempt): array
    {
        $this->assertConfigured();
        $paymentId = (string) ($attempt->provider_session_id ?? '');
        if ($paymentId === '') {
            return [
                'status' => PaymentAttemptStatus::Unknown->value,
                'provider_txn_id' => null,
                'sanitized_payload' => ['error' => 'missing_payment_id'],
            ];
        }

        $queried = $this->client->queryPayment($paymentId);
        $txStatus = strtolower((string) ($queried['transactionStatus'] ?? ''));
        $status = match ($txStatus) {
            'completed' => PaymentAttemptStatus::Captured->value,
            'initiated' => PaymentAttemptStatus::Pending->value,
            'failed' => PaymentAttemptStatus::Failed->value,
            'cancelled', 'canceled' => PaymentAttemptStatus::Cancelled->value,
            default => PaymentAttemptStatus::Unknown->value,
        };

        return [
            'status' => $status,
            'provider_txn_id' => (string) ($queried['trxID'] ?? $queried['trxId'] ?? $paymentId),
            'sanitized_payload' => PayloadSanitizer::sanitize([
                'paymentID' => $paymentId,
                'transactionStatus' => $txStatus,
                'amount' => $queried['amount'] ?? null,
                'currency' => $queried['currency'] ?? null,
            ]),
        ];
    }

    public function refund(PaymentAttempt $attempt, Refund $refund): array
    {
        $this->assertConfigured();
        $paymentId = (string) ($attempt->provider_session_id ?? '');
        $trxId = (string) ($attempt->provider_payload['trxID'] ?? $attempt->provider_payload['provider_txn_id'] ?? '');
        if ($paymentId === '' || $trxId === '') {
            throw new DomainException('Missing bKash paymentID/trxID for refund.', 422, 'bkash_missing_refund_refs');
        }

        $response = $this->client->refund([
            'paymentId' => $paymentId,
            'trxId' => $trxId,
            'refundAmount' => Money::toMajor((int) $refund->amount_minor),
            'sku' => $attempt->attempt_ref,
            'reason' => 'Order refund '.$refund->refund_ref,
        ]);

        $refundStatus = (string) ($response['refundTransactionStatus'] ?? '');
        $ok = strtolower($refundStatus) === 'completed';

        return [
            'provider_refund_id' => (string) ($response['refundTrxId'] ?? $refund->refund_ref),
            'status' => $ok ? 'posted' : 'failed',
            'sanitized_payload' => PayloadSanitizer::sanitize([
                'refundTransactionStatus' => $refundStatus,
                'refundTrxId' => $response['refundTrxId'] ?? null,
                'originalTrxId' => $response['originalTrxId'] ?? null,
                'refundAmount' => $response['refundAmount'] ?? null,
            ]),
        ];
    }

    private function attemptRefForPaymentId(string $paymentId): ?string
    {
        if ($paymentId === '') {
            return null;
        }

        $attempt = PaymentAttempt::query()->where('provider_session_id', $paymentId)->first();

        return $attempt?->attempt_ref;
    }

    private function assertConfigured(): void
    {
        if (! (bool) config('shopmind.payments.bkash.enabled')
            || ! filled(config('shopmind.payments.bkash.app_key'))
            || ! filled(config('shopmind.payments.bkash.app_secret'))
            || ! filled(config('shopmind.payments.bkash.username'))
            || ! filled(config('shopmind.payments.bkash.password'))) {
            throw new DomainException(
                'bKash is not configured.',
                503,
                'payment_provider_unavailable',
            );
        }
    }
}
