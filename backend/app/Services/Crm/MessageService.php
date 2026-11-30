<?php

namespace App\Services\Crm;

use App\Enums\CrmChannel;
use App\Enums\MessageDeliveryStatus;
use App\Exceptions\DomainException;
use App\Models\CrmConversation;
use App\Models\CrmMessage;
use App\Models\CrmMessageEvent;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class MessageService
{
    public function __construct(
        private readonly ChannelProviderManager $channels,
        private readonly ConsentService $consent,
        private readonly MessagingWindowGuard $messagingWindow,
        private readonly ConversationAuditService $audit,
        private readonly CrmAnalyticsService $analytics,
        private readonly CustomerProfileService $profiles,
    ) {}

    /**
     * @param  array{idempotency_key?: string, author_type?: string, requires_approval?: bool, ai_reply_suggestion_id?: int, bypass_messaging_window?: bool, template_name?: string}  $options
     */
    public function send(
        CrmConversation $conversation,
        string $body,
        string $direction,
        ?User $actor = null,
        array $options = [],
    ): CrmMessage {
        if ($idempotency = $options['idempotency_key'] ?? null) {
            $existing = CrmMessage::query()->where('idempotency_key', $idempotency)->first();
            if ($existing) {
                return $existing;
            }
        }

        $authorType = $options['author_type'] ?? ($direction === 'inbound' ? 'customer' : 'agent');
        $channel = CrmChannel::tryFrom($conversation->channel) ?? CrmChannel::Website;

        if ($direction === 'outbound' && $conversation->user && $channel->requiresOutboundConsent()) {
            $this->consent->assertOutboundAllowed($conversation->user, $channel);
        }

        if ($direction === 'outbound' && empty($options['requires_approval'])) {
            $this->messagingWindow->assertOutboundAllowed($conversation, $options);
        }

        $provider = $this->channels->driver($conversation->channel);

        return DB::transaction(function () use ($conversation, $body, $direction, $actor, $options, $authorType, $provider) {
            $message = CrmMessage::query()->create([
                'message_ref' => 'MSG-'.strtoupper(Str::random(12)),
                'crm_conversation_id' => $conversation->id,
                'support_ticket_id' => $conversation->support_ticket_id,
                'user_id' => $actor?->id ?? $conversation->user_id,
                'direction' => $direction,
                'author_type' => $authorType,
                'channel' => $conversation->channel,
                'body' => $body,
                'delivery_status' => MessageDeliveryStatus::Queued->value,
                'idempotency_key' => $options['idempotency_key'] ?? null,
                'requires_approval' => (bool) ($options['requires_approval'] ?? false),
                'ai_reply_suggestion_id' => $options['ai_reply_suggestion_id'] ?? null,
                'meta' => null,
            ]);

            if ($message->requires_approval) {
                $message->delivery_status = MessageDeliveryStatus::Queued->value;
                $message->meta = ['note' => 'Awaiting approval — not sent to channel'];
                $message->save();

                return $message;
            }

            $result = $provider->send($conversation, $message);
            $status = MessageDeliveryStatus::from($result['delivery_status']);

            // Hard rule: never mark delivered unless provider supports receipts AND returned delivered.
            if ($status === MessageDeliveryStatus::Delivered && ! $provider->supportsDeliveryReceipts()) {
                $status = MessageDeliveryStatus::Sent;
            }

            $message->forceFill([
                'provider_message_id' => $result['provider_message_id'],
                'delivery_status' => $status->value,
                'meta' => $result['meta'],
                'sent_at' => in_array($status, [MessageDeliveryStatus::Sent, MessageDeliveryStatus::Recorded, MessageDeliveryStatus::Delivered], true)
                    ? now()
                    : null,
                'delivered_at' => $status === MessageDeliveryStatus::Delivered ? now() : null,
                'failed_at' => $status === MessageDeliveryStatus::Failed ? now() : null,
            ])->save();

            $conversation->last_message_at = now();
            $conversation->save();

            if ($conversation->user_id) {
                $this->profiles->touchContacted($conversation->user);
            }

            CrmMessageEvent::query()->create([
                'crm_conversation_id' => $conversation->id,
                'event_type' => 'message.'.$direction,
                'payload' => [
                    'message_ref' => $message->message_ref,
                    'delivery_status' => $message->delivery_status,
                    'author_type' => $authorType,
                ],
                'occurred_at' => now(),
            ]);

            $this->audit->record($conversation, 'message_sent', $actor, null, $message->message_ref, [
                'delivery_status' => $message->delivery_status,
            ]);
            $this->analytics->track('message.sent', $conversation->user, $conversation, null, $conversation->channel, [
                'direction' => $direction,
                'delivery_status' => $message->delivery_status,
            ]);

            return $message->fresh();
        });
    }

    public function applyDeliveryUpdate(string $providerMessageId, string $status): ?CrmMessage
    {
        $message = CrmMessage::query()->where('provider_message_id', $providerMessageId)->first();
        if (! $message) {
            return null;
        }

        $provider = $this->channels->driver($message->channel);
        $newStatus = MessageDeliveryStatus::tryFrom($status) ?? MessageDeliveryStatus::Unknown;

        if ($newStatus === MessageDeliveryStatus::Delivered && ! $provider->supportsDeliveryReceipts()) {
            // Ignore unverified delivery claims
            return $message;
        }

        $message->delivery_status = $newStatus->value;
        if ($newStatus === MessageDeliveryStatus::Delivered) {
            $message->delivered_at = now();
        }
        if ($newStatus === MessageDeliveryStatus::Failed) {
            $message->failed_at = now();
        }
        $message->save();

        CrmMessageEvent::query()->create([
            'crm_conversation_id' => $message->crm_conversation_id,
            'event_type' => 'message.delivery_update',
            'payload' => [
                'message_ref' => $message->message_ref,
                'delivery_status' => $message->delivery_status,
                'provider_confirmed' => true,
            ],
            'occurred_at' => now(),
        ]);

        return $message->fresh();
    }
}
