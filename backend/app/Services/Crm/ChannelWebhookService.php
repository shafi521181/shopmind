<?php

namespace App\Services\Crm;

use App\Exceptions\DomainException;
use App\Models\ChannelWebhookEvent;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ChannelWebhookService
{
    public function __construct(
        private readonly ChannelProviderManager $channels,
        private readonly ConversationService $conversations,
        private readonly MessageService $messages,
        private readonly AiReplyService $aiReplies,
    ) {}

    /**
     * @param  array<string, string>  $headers
     * @param  array<string, mixed>  $payload
     */
    public function handle(string $channel, array $headers, array $payload, string $rawBody): ChannelWebhookEvent
    {
        $provider = $this->channels->driver($channel);
        if (! $provider->isAvailable() && $channel !== 'website') {
            throw new DomainException("Channel {$channel} webhooks unavailable.", 503, 'channel_unavailable');
        }

        $normalized = $provider->parseWebhook($payload);
        $idempotencyKey = $channel.':'.($normalized['provider_event_id'] ?? hash('sha256', $rawBody));

        // Signature before idempotency short-circuit so forged replays still 401.
        $verified = $provider->verifyWebhookSignature($headers, $payload, $rawBody);
        if (! $verified) {
            throw new DomainException('Invalid channel webhook signature.', 401, 'invalid_webhook_signature');
        }

        $existing = ChannelWebhookEvent::query()->where('idempotency_key', $idempotencyKey)->first();
        if ($existing && $existing->processing_status === 'processed') {
            return $existing;
        }

        $event = $existing ?? ChannelWebhookEvent::query()->create([
            'event_uuid' => (string) Str::uuid(),
            'channel' => $channel,
            'provider_event_id' => $normalized['provider_event_id'],
            'idempotency_key' => $idempotencyKey,
            'signature_status' => 'verified',
            'processing_status' => 'pending',
            'payload' => $normalized['sanitized_payload'],
            'received_at' => now(),
        ]);

        return DB::transaction(function () use ($event, $normalized, $channel) {
            $locked = ChannelWebhookEvent::query()->whereKey($event->id)->lockForUpdate()->firstOrFail();
            if ($locked->processing_status === 'processed') {
                return $locked;
            }

            if (! empty($normalized['delivery_update']['provider_message_id'])) {
                $this->messages->applyDeliveryUpdate(
                    $normalized['delivery_update']['provider_message_id'],
                    $normalized['delivery_update']['status'],
                );
            }

            if (! empty($normalized['body']) && ($normalized['direction'] ?? 'inbound') === 'inbound') {
                $threadId = $normalized['external_thread_id'] ?? ('webhook-'.$normalized['provider_event_id']);
                $conversation = $this->conversations->findOrCreateByExternal($channel, (string) $threadId);
                $inbound = $this->messages->send(
                    $conversation,
                    (string) $normalized['body'],
                    'inbound',
                    $conversation->user,
                    [
                        'author_type' => 'customer',
                        'idempotency_key' => 'wh-msg-'.$normalized['provider_event_id'],
                    ],
                );
                $this->aiReplies->suggest($conversation, $inbound);
                $locked->related_conversation_ref = $conversation->conversation_ref;
            }

            $locked->forceFill([
                'processing_status' => 'processed',
                'processed_at' => now(),
            ])->save();

            return $locked->fresh();
        });
    }
}
