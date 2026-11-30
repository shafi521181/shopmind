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
 * Instagram Messaging API (Meta). Live sends gated; messaging windows apply in production.
 */
class InstagramMessagingProvider implements ChannelProvider
{
    use VerifiesMetaSignatures;

    public function __construct(private readonly SocialHttpClient $http) {}

    public function code(): string
    {
        return 'instagram';
    }

    public function isSandbox(): bool
    {
        return $this->http->mockTransport();
    }

    public function isAvailable(): bool
    {
        return (bool) config('shopmind.crm.channels.instagram.enabled', false)
            && filled(config('shopmind.crm.channels.instagram.access_token'));
    }

    public function capabilities(): array
    {
        return config('shopmind.crm.channels.instagram.capabilities', ['chat', 'webhooks']);
    }

    public function supportsDeliveryReceipts(): bool
    {
        return (bool) config('shopmind.crm.channels.instagram.supports_delivery_receipts', true);
    }

    public function send(CrmConversation $conversation, CrmMessage $message, array $options = []): array
    {
        if (! $this->isAvailable()) {
            throw new DomainException('Instagram channel unavailable.', 503, 'channel_unavailable');
        }

        $igid = $conversation->external_thread_id;
        if (! filled($igid)) {
            throw new DomainException('Instagram conversation missing IGSID thread id.', 422, 'missing_thread');
        }

        $token = (string) config('shopmind.crm.channels.instagram.access_token');
        $base = rtrim((string) config('shopmind.crm.graph_base_url', 'https://graph.facebook.com'), '/');
        $version = (string) config('shopmind.crm.graph_version', 'v21.0');
        $igUserId = (string) config('shopmind.crm.channels.instagram.ig_user_id', 'me');
        $pathId = $igUserId !== '' ? $igUserId : 'me';
        $url = "{$base}/{$version}/{$pathId}/messages";

        $payload = [
            'recipient' => ['id' => (string) $igid],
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
                    ? 'Mock Instagram send — not delivered to a real IG inbox.'
                    : 'Live Instagram send attempted — delivery UNVERIFIED until ops confirms.',
            ],
        ];
    }

    public function verifyWebhookSignature(array $headers, array $payload, string $rawBody): bool
    {
        $secret = (string) (
            config('shopmind.crm.channels.instagram.app_secret')
            ?: config('shopmind.crm.channels.instagram.webhook_secret')
        );
        $body = $rawBody !== '' ? $rawBody : (json_encode($payload) ?: '');
        if (! $this->verifyMetaHubSignature($body, $secret, $headers)) {
            return false;
        }

        $ts = $payload['entry'][0]['messaging'][0]['timestamp']
            ?? $payload['entry'][0]['time']
            ?? null;
        $unix = null;
        if ($ts !== null) {
            $int = (int) $ts;
            $unix = $int > 10_000_000_000 ? (int) floor($int / 1000) : $int;
        }

        return $this->webhookTimestampFresh($unix);
    }

    public function parseWebhook(array $payload): array
    {
        // Instagram Messaging webhooks mirror Messenger-style messaging arrays.
        $messaging = $payload['entry'][0]['messaging'][0] ?? null;
        if (! is_array($messaging)) {
            throw new DomainException('Instagram webhook missing messaging event.', 422, 'invalid_webhook_payload');
        }

        $mid = (string) ($messaging['message']['mid'] ?? ('ig_'.Str::uuid()));
        $text = (string) ($messaging['message']['text'] ?? '');
        $sender = (string) ($messaging['sender']['id'] ?? '');

        return [
            'provider_event_id' => $mid,
            'external_thread_id' => $sender !== '' ? $sender : null,
            'body' => $text !== '' ? $text : null,
            'direction' => 'inbound',
            'delivery_update' => null,
            'sanitized_payload' => is_array(json_decode(json_encode($payload), true))
                ? json_decode(json_encode($payload), true)
                : [],
        ];
    }
}
