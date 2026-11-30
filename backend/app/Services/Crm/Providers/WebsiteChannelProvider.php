<?php

namespace App\Services\Crm\Providers;

use App\Enums\MessageDeliveryStatus;
use App\Models\CrmConversation;
use App\Models\CrmMessage;
use App\Services\Crm\Contracts\ChannelProvider;
use Illuminate\Support\Str;

/**
 * First-party website chat. Messages are recorded locally.
 * Does NOT claim provider "delivered" — status stays "recorded".
 */
class WebsiteChannelProvider implements ChannelProvider
{
    public function code(): string
    {
        return 'website';
    }

    public function isSandbox(): bool
    {
        return false;
    }

    public function isAvailable(): bool
    {
        return (bool) config('shopmind.crm.channels.website.enabled', true);
    }

    public function capabilities(): array
    {
        return config('shopmind.crm.channels.website.capabilities', ['chat', 'tickets']);
    }

    public function supportsDeliveryReceipts(): bool
    {
        return false;
    }

    public function send(CrmConversation $conversation, CrmMessage $message, array $options = []): array
    {
        return [
            'provider_message_id' => 'web_'.$message->message_ref,
            'delivery_status' => MessageDeliveryStatus::Recorded->value,
            'meta' => [
                'mode' => config('shopmind.crm.channels.website.mode_label'),
                'note' => 'Website message recorded locally — not a third-party delivery confirmation.',
            ],
        ];
    }

    public function verifyWebhookSignature(array $headers, array $payload, string $rawBody): bool
    {
        // First-party events are authenticated via Sanctum session, not channel HMAC.
        // Allow signed sandbox webhook secret for automated tests of the webhook pipeline.
        $secret = (string) config('shopmind.crm.channels.website.webhook_secret', 'website-webhook-secret');
        $provided = $headers['X-Website-Signature'] ?? $headers['x-website-signature'] ?? null;
        if ($provided === null) {
            return true;
        }

        $expected = hash_hmac('sha256', $rawBody !== '' ? $rawBody : json_encode($payload), $secret);

        return hash_equals($expected, (string) $provided);
    }

    public function parseWebhook(array $payload): array
    {
        return [
            'provider_event_id' => $payload['event_id'] ?? ('web_evt_'.Str::uuid()),
            'external_thread_id' => $payload['thread_id'] ?? null,
            'body' => $payload['body'] ?? null,
            'direction' => $payload['direction'] ?? 'inbound',
            'delivery_update' => isset($payload['delivery'])
                ? [
                    'provider_message_id' => (string) $payload['delivery']['provider_message_id'],
                    'status' => (string) $payload['delivery']['status'],
                ]
                : null,
            'sanitized_payload' => collect($payload)->except(['access_token', 'password'])->all(),
        ];
    }
}
