<?php

namespace App\Services\Payments\Contracts;

use App\Models\Order;
use App\Models\PaymentAttempt;
use App\Models\Refund;

/**
 * Provider-independent payment gateway contract.
 * Implementations must never persist PAN/CVV/full track data.
 */
interface PaymentProvider
{
    public function code(): string;

    public function isSandbox(): bool;

    /**
     * @param  array<string, mixed>  $options
     * @return array{
     *     provider_session_id: string,
     *     redirect_url: string|null,
     *     status: string,
     *     payload: array<string, mixed>
     * }
     */
    public function initiate(Order $order, PaymentAttempt $attempt, array $options = []): array;

    /**
     * Verify webhook authenticity. Return false if signature invalid.
     *
     * @param  array<string, string>  $headers
     * @param  array<string, mixed>  $payload
     */
    public function verifyWebhookSignature(array $headers, array $payload, string $rawBody): bool;

    /**
     * Normalize provider callback into a canonical outcome.
     *
     * @param  array<string, mixed>  $payload
     * @return array{
     *     attempt_ref: string|null,
     *     provider_event_id: string|null,
     *     status: string,
     *     provider_txn_id: string|null,
     *     amount_minor: int|null,
     *     sanitized_payload: array<string, mixed>
     * }
     */
    public function parseWebhook(array $payload): array;

    /**
     * Ask the provider for authoritative status when outcome is ambiguous.
     *
     * @return array{status: string, provider_txn_id: string|null, sanitized_payload: array<string, mixed>}
     */
    public function queryStatus(PaymentAttempt $attempt): array;

    /**
     * @return array{provider_refund_id: string, status: string, sanitized_payload: array<string, mixed>}
     */
    public function refund(PaymentAttempt $attempt, Refund $refund): array;
}
