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
 * Facebook Messenger Send API / webhooks (official Meta). Live sends gated.
 */
class MessengerProvider implements ChannelProvider
{
    use VerifiesMetaSignatures;

    public function __construct(private readonly SocialHttpClient $http) {}

    public function code(): string
    {
        return 'messenger';
    }

    public function isSandbox(): bool
    {
        return $this->http->mockTransport();
    }

    public function isAvailable(): bool
    {
        return (bool) config('shopmind.crm.channels.messenger.enabled', false)
            && filled(config('shopmind.crm.channels.messenger.page_access_token'))
            && filled(config('shopmind.crm.channels.messenger.app_secret'));
    }

    public function capabilities(): array
    {
        return config('shopmind.crm.channels.messenger.capabilities', ['chat', 'webhooks']);
    }

    public function supportsDeliveryReceipts(): bool
    {
        return (bool) config('shopmind.crm.channels.messenger.supports_delivery_receipts', true);
    }

    public function send(CrmConversation $conversation, CrmMessage $message, array $options = []): array
    {
        if (! $this->isAvailable()) {
            throw new DomainException('Messenger channel unavailable.', 503, 'channel_unavailable');
        }

        $psid = $conversation->external_thread_id;
        if (! filled($psid)) {
            throw new DomainException('Messenger conversation missing PSID thread id.', 422, 'missing_thread');
        }

        $token = (string) config('shopmind.crm.channels.messenger.page_access_token');
        $base = rtrim((string) config('shopmind.crm.graph_base_url', 'https://graph.facebook.com'), '/');
        $version = (string) config('shopmind.crm.graph_version', 'v21.0');
        $url = "{$base}/{$version}/me/messages";

        $payload = [
            'recipient' => ['id' => (string) $psid],
            'messaging_type' => 'RESPONSE',
            'message' => ['text' => $message->body],
        ];

        $result = $this->http->postJson($url, $token, $payload);
        $providerId = $result['body']['message_id'] ?? $result['body']['messages'][0]['id'] ?? null;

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
                    ? 'Mock Messenger send — not delivered to a real inbox.'
                    : 'Live Messenger send attempted — delivery UNVERIFIED until ops confirms.',
            ],
        ];
    }

    public function verifyWebhookSignature(array $headers, array $payload, string $rawBody): bool
    {
        $secret = (string) config('shopmind.crm.channels.messenger.app_secret');
        $body = $rawBody !== '' ? $rawBody : (json_encode($payload) ?: '');
        if (! $this->verifyMetaHubSignature($body, $secret, $headers)) {
            return false;
        }

        $ts = $this->extractTimestamp($payload);

        return $this->webhookTimestampFresh($ts);
    }

    public function parseWebhook(array $payload): array
    {
        $messaging = $payload['entry'][0]['messaging'][0] ?? null;
        if (! is_array($messaging)) {
            throw new DomainException('Messenger webhook missing messaging event.', 422, 'invalid_webhook_payload');
        }

        if (isset($messaging['delivery'])) {
            $mids = $messaging['delivery']['mids'] ?? [];
            $mid = is_array($mids) && isset($mids[0]) ? (string) $mids[0] : ('msg_del_'.Str::uuid());

            return [
                'provider_event_id' => 'delivery:'.$mid,
                'external_thread_id' => isset($messaging['sender']['id']) ? (string) $messaging['sender']['id'] : null,
                'body' => null,
                'direction' => 'system',
                'delivery_update' => [
                    'provider_message_id' => $mid,
                    'status' => MessageDeliveryStatus::Delivered->value,
                ],
                'sanitized_payload' => $this->sanitize($payload),
            ];
        }

        $mid = (string) ($messaging['message']['mid'] ?? ('msg_'.Str::uuid()));
        $text = (string) ($messaging['message']['text'] ?? '');
        $sender = (string) ($messaging['sender']['id'] ?? '');

        return [
            'provider_event_id' => $mid,
            'external_thread_id' => $sender !== '' ? $sender : null,
            'body' => $text !== '' ? $text : null,
            'direction' => 'inbound',
            'delivery_update' => null,
            'sanitized_payload' => $this->sanitize($payload),
        ];
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private function extractTimestamp(array $payload): ?int
    {
        $ts = $payload['entry'][0]['messaging'][0]['timestamp'] ?? null;
        if ($ts === null) {
            return null;
        }

        // Messenger timestamps are often milliseconds.
        $int = (int) $ts;

        return $int > 10_000_000_000 ? (int) floor($int / 1000) : $int;
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    private function sanitize(array $payload): array
    {
        $json = json_encode($payload);
        $decoded = is_string($json) ? json_decode($json, true) : [];

        return is_array($decoded) ? $decoded : [];
    }
}
