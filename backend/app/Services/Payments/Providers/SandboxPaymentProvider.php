<?php

namespace App\Services\Payments\Providers;

use App\Enums\PaymentAttemptStatus;
use App\Models\Order;
use App\Models\PaymentAttempt;
use App\Models\Refund;
use App\Services\Payments\Contracts\PaymentProvider;
use App\Services\Payments\Support\PayloadSanitizer;
use Illuminate\Support\Str;

/**
 * Explicitly labeled sandbox gateway — NOT a real payment processor.
 */
class SandboxPaymentProvider implements PaymentProvider
{
    public function code(): string
    {
        return 'sandbox';
    }

    public function isSandbox(): bool
    {
        return true;
    }

    public function initiate(Order $order, PaymentAttempt $attempt, array $options = []): array
    {
        $sessionId = 'sandbox_sess_'.Str::lower(Str::random(16));
        $base = rtrim((string) config('shopmind.frontend_url'), '/');

        return [
            'provider_session_id' => $sessionId,
            'redirect_url' => $base.'/checkout/sandbox-pay?attempt='.$attempt->attempt_ref.'&mode=sandbox',
            'status' => PaymentAttemptStatus::RequiresAction->value,
            'payload' => PayloadSanitizer::sanitize([
                'mode' => config('shopmind.payments.sandbox.mode_label'),
                'order_number' => $order->order_number,
                'amount_minor' => $attempt->amount_minor,
                'currency_code' => $attempt->currency_code,
                'note' => 'Simulated payment only. Do not treat as real capture.',
                'simulate' => $options['simulate'] ?? 'success',
            ]),
        ];
    }

    public function verifyWebhookSignature(array $headers, array $payload, string $rawBody): bool
    {
        $secret = (string) config('shopmind.payments.sandbox.webhook_secret');
        $provided = $headers['X-Sandbox-Signature']
            ?? $headers['x-sandbox-signature']
            ?? ($payload['signature'] ?? null);

        if ($provided === null || $provided === '') {
            return false;
        }

        $expected = hash_hmac('sha256', $rawBody !== '' ? $rawBody : json_encode($payload), $secret);

        return hash_equals($expected, (string) $provided);
    }

    public function parseWebhook(array $payload): array
    {
        $status = match ((string) ($payload['result'] ?? 'unknown')) {
            'success', 'captured', 'paid' => PaymentAttemptStatus::Captured->value,
            'authorized' => PaymentAttemptStatus::Authorized->value,
            'pending' => PaymentAttemptStatus::Pending->value,
            'failed' => PaymentAttemptStatus::Failed->value,
            'cancelled' => PaymentAttemptStatus::Cancelled->value,
            default => PaymentAttemptStatus::Unknown->value,
        };

        return [
            'attempt_ref' => $payload['attempt_ref'] ?? null,
            'provider_event_id' => $payload['event_id'] ?? ('sandbox_evt_'.Str::uuid()),
            'status' => $status,
            'provider_txn_id' => $payload['txn_id'] ?? ('sandbox_txn_'.Str::random(10)),
            'amount_minor' => isset($payload['amount_minor']) ? (int) $payload['amount_minor'] : null,
            'sanitized_payload' => PayloadSanitizer::sanitize($payload),
        ];
    }

    public function queryStatus(PaymentAttempt $attempt): array
    {
        $simulate = $attempt->provider_payload['simulate'] ?? 'success';
        $status = match ($simulate) {
            'fail' => PaymentAttemptStatus::Failed->value,
            'pending' => PaymentAttemptStatus::Pending->value,
            'cancel' => PaymentAttemptStatus::Cancelled->value,
            'unknown' => PaymentAttemptStatus::Unknown->value,
            default => PaymentAttemptStatus::Captured->value,
        };

        return [
            'status' => $status,
            'provider_txn_id' => 'sandbox_query_'.$attempt->id,
            'sanitized_payload' => [
                'mode' => config('shopmind.payments.sandbox.mode_label'),
                'queried_at' => now()->toIso8601String(),
                'simulate' => $simulate,
            ],
        ];
    }

    public function refund(PaymentAttempt $attempt, Refund $refund): array
    {
        return [
            'provider_refund_id' => 'sandbox_rf_'.Str::random(12),
            'status' => 'posted',
            'sanitized_payload' => [
                'mode' => config('shopmind.payments.sandbox.mode_label'),
                'amount_minor' => $refund->amount_minor,
                'note' => 'Sandbox refund — not a real money movement.',
            ],
        ];
    }
}
