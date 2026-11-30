<?php

namespace App\Services\Crm\Contracts;

use App\Models\CrmConversation;
use App\Models\CrmMessage;

/**
 * Omnichannel adapter. Capabilities differ per channel — do not assume parity.
 */
interface ChannelProvider
{
    public function code(): string;

    public function isSandbox(): bool;

    public function isAvailable(): bool;

    /** @return list<string> */
    public function capabilities(): array;

    public function supportsDeliveryReceipts(): bool;

    /**
     * @param  array<string, mixed>  $options
     * @return array{provider_message_id: ?string, delivery_status: string, meta: array<string, mixed>}
     */
    public function send(CrmConversation $conversation, CrmMessage $message, array $options = []): array;

    /**
     * @param  array<string, string>  $headers
     * @param  array<string, mixed>  $payload
     */
    public function verifyWebhookSignature(array $headers, array $payload, string $rawBody): bool;

    /**
     * @param  array<string, mixed>  $payload
     * @return array{
     *   provider_event_id: ?string,
     *   external_thread_id: ?string,
     *   body: ?string,
     *   direction: string,
     *   delivery_update?: array{provider_message_id: string, status: string},
     *   sanitized_payload: array<string, mixed>
     * }
     */
    public function parseWebhook(array $payload): array;
}
