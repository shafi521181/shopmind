<?php

namespace App\Services\Payments;

use App\Exceptions\DomainException;
use App\Models\PaymentAttempt;
use App\Models\PaymentWebhookEvent;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PaymentWebhookService
{
    public function __construct(
        private readonly PaymentProviderManager $providers,
        private readonly PaymentService $payments,
    ) {}

    /**
     * @param  array<string, string>  $headers
     * @param  array<string, mixed>  $payload
     */
    public function handle(string $providerCode, array $headers, array $payload, string $rawBody): PaymentWebhookEvent
    {
        $provider = $this->providers->driver($providerCode);

        // Verify signature BEFORE parseWebhook (parse may call validate/execute APIs).
        $verified = $provider->verifyWebhookSignature($headers, $payload, $rawBody);
        $eventIdHint = $this->eventIdHint($providerCode, $payload, $rawBody);
        $idempotencyKey = $providerCode.':'.$eventIdHint;

        $existing = PaymentWebhookEvent::query()->where('idempotency_key', $idempotencyKey)->first();
        if ($existing && $existing->processing_status === 'processed') {
            return $existing;
        }

        if (! $verified) {
            $event = $existing ?? PaymentWebhookEvent::query()->create([
                'event_uuid' => (string) Str::uuid(),
                'provider' => $providerCode,
                'provider_event_id' => $eventIdHint,
                'idempotency_key' => $idempotencyKey,
                'signature_status' => 'invalid',
                'processing_status' => 'failed',
                'payload' => ['rejected' => 'invalid_signature'],
                'related_attempt_ref' => null,
                'error_message' => 'Webhook signature verification failed.',
                'received_at' => now(),
                'processed_at' => now(),
            ]);

            if ($existing) {
                $event->forceFill([
                    'signature_status' => 'invalid',
                    'processing_status' => 'failed',
                    'error_message' => 'Webhook signature verification failed.',
                    'processed_at' => now(),
                ])->save();
            }

            throw new DomainException('Invalid payment webhook signature.', 401, 'invalid_webhook_signature');
        }

        $normalizedPreview = $provider->parseWebhook($payload);
        $providerEventId = (string) ($normalizedPreview['provider_event_id'] ?? $eventIdHint);
        // Prefer authoritative provider_event_id for idempotency after successful parse.
        $idempotencyKey = $providerCode.':'.$providerEventId;
        $existing = PaymentWebhookEvent::query()->where('idempotency_key', $idempotencyKey)->first();
        if ($existing && $existing->processing_status === 'processed') {
            return $existing;
        }

        $signatureStatus = 'verified';

        $event = $existing ?? PaymentWebhookEvent::query()->create([
            'event_uuid' => (string) Str::uuid(),
            'provider' => $providerCode,
            'provider_event_id' => $providerEventId,
            'idempotency_key' => $idempotencyKey,
            'signature_status' => $signatureStatus,
            'processing_status' => 'pending',
            'payload' => $normalizedPreview['sanitized_payload'] ?? [],
            'related_attempt_ref' => $normalizedPreview['attempt_ref'] ?? null,
            'received_at' => now(),
        ]);

        return DB::transaction(function () use ($event, $normalizedPreview) {
            $locked = PaymentWebhookEvent::query()->whereKey($event->id)->lockForUpdate()->firstOrFail();
            if ($locked->processing_status === 'processed') {
                return $locked;
            }

            $attemptRef = $normalizedPreview['attempt_ref'] ?? null;
            if (! $attemptRef) {
                $locked->forceFill([
                    'processing_status' => 'ignored',
                    'error_message' => 'No attempt_ref in payload.',
                    'processed_at' => now(),
                ])->save();

                return $locked;
            }

            $attempt = PaymentAttempt::query()->where('attempt_ref', $attemptRef)->first();
            if (! $attempt) {
                $locked->forceFill([
                    'processing_status' => 'failed',
                    'error_message' => 'Payment attempt not found.',
                    'processed_at' => now(),
                ])->save();

                throw new DomainException('Payment attempt not found for webhook.', 404, 'attempt_not_found');
            }

            $this->payments->applyProviderOutcome($attempt, $normalizedPreview);

            $locked->forceFill([
                'processing_status' => 'processed',
                'related_attempt_ref' => $attemptRef,
                'processed_at' => now(),
            ])->save();

            return $locked->fresh();
        });
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private function eventIdHint(string $providerCode, array $payload, string $rawBody): string
    {
        $hint = match ($providerCode) {
            'sslcommerz' => (string) ($payload['val_id'] ?? $payload['tran_id'] ?? ''),
            'bkash' => (string) ($payload['paymentID'] ?? $payload['paymentId'] ?? ''),
            default => '',
        };

        if ($hint !== '') {
            return $hint;
        }

        return hash('sha256', $rawBody !== '' ? $rawBody : json_encode($payload));
    }
}
