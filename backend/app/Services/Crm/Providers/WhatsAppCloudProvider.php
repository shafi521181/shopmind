<?php

namespace App\Services\Crm\Providers;

use App\Enums\MessageDeliveryStatus;
use App\Exceptions\DomainException;
use App\Models\CrmConversation;
use App\Models\CrmMessage;
use App\Services\Crm\Contracts\ChannelProvider;
use App\Services\Crm\Providers\Concerns\VerifiesMetaSignatures;
use Illuminate\Support\Str;

/**
 * WhatsApp Cloud API adapter (official Meta Graph). Live sends gated.
 */
class WhatsAppCloudProvider implements ChannelProvider
{
    use VerifiesMetaSignatures;

    public function __construct(private readonly SocialHttpClient $http) {}

    public function code(): string
    {
        return 'whatsapp';
    }

    public function isSandbox(): bool
    {
        return $this->http->mockTransport();
    }

    public function isAvailable(): bool
    {
        return (bool) config('shopmind.crm.channels.whatsapp.enabled', false)
            && filled(config('shopmind.crm.channels.whatsapp.access_token'))
            && filled(config('shopmind.crm.channels.whatsapp.phone_number_id'));
    }

    public function capabilities(): array
    {
        return config('shopmind.crm.channels.whatsapp.capabilities', ['chat', 'templates', 'webhooks']);
    }

    public function supportsDeliveryReceipts(): bool
    {
        return (bool) config('shopmind.crm.channels.whatsapp.supports_delivery_receipts', true);
    }

    public function send(CrmConversation $conversation, CrmMessage $message, array $options = []): array
    {
        if (! $this->isAvailable()) {
            throw new DomainException('WhatsApp channel unavailable.', 503, 'channel_unavailable');
        }

        $to = $conversation->external_thread_id;
        if (! filled($to)) {
            throw new DomainException('WhatsApp conversation missing recipient thread id.', 422, 'missing_thread');
        }

        $phoneNumberId = (string) config('shopmind.crm.channels.whatsapp.phone_number_id');
        $token = (string) config('shopmind.crm.channels.whatsapp.access_token');
        $base = rtrim((string) config('shopmind.crm.graph_base_url', 'https://graph.facebook.com'), '/');
        $version = (string) config('shopmind.crm.graph_version', 'v21.0');
        $url = "{$base}/{$version}/{$phoneNumberId}/messages";

        $payload = [
            'messaging_product' => 'whatsapp',
            'to' => preg_replace('/\D+/', '', (string) $to) ?: (string) $to,
            'type' => 'text',
            'text' => ['body' => $message->body],
        ];

        $result = $this->http->postJson($url, $token, $payload);
        $providerId = $result['body']['messages'][0]['id']
            ?? $result['body']['message_id']
            ?? null;

        if (! $result['ok'] || ! $providerId) {
            return [
                'provider_message_id' => $providerId,
                'delivery_status' => MessageDeliveryStatus::Failed->value,
                'meta' => [
                    'mode' => $result['mode'],
                    'attempts' => $result['attempts'],
                    'error' => $result['body']['error'] ?? 'send_failed',
                    'accuracy_status' => 'UNVERIFIED',
                ],
            ];
        }

        return [
            'provider_message_id' => (string) $providerId,
            'delivery_status' => MessageDeliveryStatus::Sent->value,
            'meta' => [
                'mode' => $result['mode'],
                'attempts' => $result['attempts'],
                'accuracy_status' => 'UNVERIFIED',
                'note' => $result['mode'] === 'mock'
                    ? 'Mock WhatsApp send — not delivered to a real handset.'
                    : 'Live WhatsApp send attempted — delivery UNVERIFIED until ops confirms.',
            ],
        ];
    }

    public function verifyWebhookSignature(array $headers, array $payload, string $rawBody): bool
    {
        $secret = (string) (
            config('shopmind.crm.channels.whatsapp.app_secret')
            ?: config('shopmind.crm.channels.whatsapp.webhook_secret')
        );

        $body = $rawBody !== '' ? $rawBody : (json_encode($payload) ?: '');
        if (! $this->verifyMetaHubSignature($body, $secret, $headers)) {
            return false;
        }

        $ts = $this->extractTimestamp($payload);

        return $this->webhookTimestampFresh($ts);
    }

    public function parseWebhook(array $payload): array
    {
        $value = $payload['entry'][0]['changes'][0]['value'] ?? [];
        if (! is_array($value)) {
            $value = [];
        }

        if (! empty($value['statuses'][0]) && is_array($value['statuses'][0])) {
            $status = $value['statuses'][0];
            $mapped = match ((string) ($status['status'] ?? '')) {
                'delivered', 'read' => MessageDeliveryStatus::Delivered->value,
                'sent' => MessageDeliveryStatus::Sent->value,
                'failed' => MessageDeliveryStatus::Failed->value,
                default => MessageDeliveryStatus::Sent->value,
            };

            return [
                'provider_event_id' => (string) ($status['id'] ?? ('wa_status_'.Str::uuid())),
                'external_thread_id' => isset($status['recipient_id']) ? (string) $status['recipient_id'] : null,
                'body' => null,
                'direction' => 'system',
                'delivery_update' => [
                    'provider_message_id' => (string) $status['id'],
                    'status' => $mapped,
                ],
                'sanitized_payload' => $this->sanitizePayload($payload),
            ];
        }

        $message = is_array($value['messages'][0] ?? null) ? $value['messages'][0] : null;
        if ($message === null) {
            throw new DomainException('WhatsApp webhook missing messages/statuses.', 422, 'invalid_webhook_payload');
        }

        $from = (string) ($message['from'] ?? '');
        $body = (string) ($message['text']['body'] ?? $message['button']['text'] ?? '');

        return [
            'provider_event_id' => (string) ($message['id'] ?? ('wa_'.Str::uuid())),
            'external_thread_id' => $from !== '' ? $from : null,
            'body' => $body !== '' ? $body : null,
            'direction' => 'inbound',
            'delivery_update' => null,
            'sanitized_payload' => $this->sanitizePayload($payload),
        ];
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private function extractTimestamp(array $payload): ?int
    {
        $messageTs = $payload['entry'][0]['changes'][0]['value']['messages'][0]['timestamp'] ?? null;
        $statusTs = $payload['entry'][0]['changes'][0]['value']['statuses'][0]['timestamp'] ?? null;
        $raw = $messageTs ?? $statusTs;
        if ($raw === null || $raw === '') {
            return null;
        }

        return (int) $raw;
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    private function sanitizePayload(array $payload): array
    {
        $json = json_encode($payload);
        $decoded = is_string($json) ? json_decode($json, true) : [];
        if (! is_array($decoded)) {
            return [];
        }

        // Strip potential phone numbers from contacts profile if present.
        unset($decoded['entry'][0]['changes'][0]['value']['contacts']);

        return $decoded;
    }
}
