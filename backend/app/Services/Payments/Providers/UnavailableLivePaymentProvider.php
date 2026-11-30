<?php

namespace App\Services\Payments\Providers;

use App\Exceptions\DomainException;
use App\Models\Order;
use App\Models\PaymentAttempt;
use App\Models\Refund;
use App\Services\Payments\Contracts\PaymentProvider;

/**
 * Stub for live gateways when credentials are not configured.
 * Forces explicit failure instead of silently faking live payments.
 */
class UnavailableLivePaymentProvider implements PaymentProvider
{
    public function __construct(
        private readonly string $providerCode,
    ) {}

    public function code(): string
    {
        return $this->providerCode;
    }

    public function isSandbox(): bool
    {
        return false;
    }

    public function initiate(Order $order, PaymentAttempt $attempt, array $options = []): array
    {
        throw new DomainException(
            "Live payment provider [{$this->providerCode}] is not configured. Use PAYMENT_PROVIDER=sandbox or supply credentials.",
            503,
            'payment_provider_unavailable',
        );
    }

    public function verifyWebhookSignature(array $headers, array $payload, string $rawBody): bool
    {
        return false;
    }

    public function parseWebhook(array $payload): array
    {
        throw new DomainException('Live payment provider is not configured.', 503, 'payment_provider_unavailable');
    }

    public function queryStatus(PaymentAttempt $attempt): array
    {
        throw new DomainException('Live payment provider is not configured.', 503, 'payment_provider_unavailable');
    }

    public function refund(PaymentAttempt $attempt, Refund $refund): array
    {
        throw new DomainException('Live payment provider is not configured.', 503, 'payment_provider_unavailable');
    }
}
