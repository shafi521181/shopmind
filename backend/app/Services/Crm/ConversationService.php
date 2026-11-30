<?php

namespace App\Services\Crm;

use App\Enums\AiReplyMode;
use App\Enums\CrmChannel;
use App\Exceptions\DomainException;
use App\Models\CrmConversation;
use App\Models\CrmMessageEvent;
use App\Models\SupportTicket;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ConversationService
{
    public function __construct(
        private readonly ChannelProviderManager $channels,
        private readonly ConversationAuditService $audit,
        private readonly CrmAnalyticsService $analytics,
        private readonly ConsentService $consent,
    ) {}

    /**
     * @param  array{channel?: string, ai_mode?: string, external_thread_id?: string, support_ticket_id?: int}  $options
     */
    public function start(?User $user, array $options = []): CrmConversation
    {
        $channelCode = $options['channel'] ?? CrmChannel::Website->value;
        $channel = CrmChannel::tryFrom($channelCode) ?? CrmChannel::Website;
        $provider = $this->channels->driver($channel->value);

        if (! $provider->isAvailable() && $channel !== CrmChannel::Website) {
            throw new DomainException(
                "Channel {$channel->value} is not available.",
                503,
                'channel_unavailable',
            );
        }

        if ($user && $channel->requiresOutboundConsent()) {
            // Starting inbound is fine; outbound later checks consent.
        }

        return DB::transaction(function () use ($user, $channel, $provider, $options) {
            $conversation = CrmConversation::query()->create([
                'conversation_ref' => 'CNV-'.strtoupper(Str::random(12)),
                'user_id' => $user?->id,
                'support_ticket_id' => $options['support_ticket_id'] ?? null,
                'channel' => $channel->value,
                'external_thread_id' => $options['external_thread_id'] ?? null,
                'status' => 'open',
                'ai_mode' => $options['ai_mode'] ?? config('shopmind.crm.default_ai_mode', AiReplyMode::ApprovalRequired->value),
                'is_sandbox_channel' => $provider->isSandbox() || $channel !== CrmChannel::Website,
                'meta' => [
                    'capabilities' => $provider->capabilities(),
                    'mode_label' => config("shopmind.crm.channels.{$channel->value}.mode_label"),
                ],
            ]);

            $this->audit->record($conversation, 'created', $user, null, 'open');
            $this->analytics->track('conversation.started', $user, $conversation, null, $channel->value);

            CrmMessageEvent::query()->create([
                'crm_conversation_id' => $conversation->id,
                'event_type' => 'conversation.started',
                'payload' => ['channel' => $channel->value],
                'occurred_at' => now(),
            ]);

            return $conversation;
        });
    }

    public function linkTicket(CrmConversation $conversation, SupportTicket $ticket): CrmConversation
    {
        $conversation->support_ticket_id = $ticket->id;
        $conversation->save();
        $ticket->crm_conversation_id = $conversation->id;
        $ticket->save();

        $this->audit->record($conversation, 'ticket_linked', null, null, $ticket->ticket_number);

        return $conversation->fresh();
    }

    public function assign(CrmConversation $conversation, User $assignee, User $actor): CrmConversation
    {
        if (! $assignee->isStaff()) {
            throw new DomainException('Assignee must be staff.', 422, 'invalid_assignee');
        }

        $from = $conversation->assigned_to;
        $conversation->assigned_to = $assignee->id;
        $conversation->save();

        $this->audit->record($conversation, 'assigned', $actor, (string) $from, (string) $assignee->id);
        $this->analytics->track('conversation.assigned', $conversation->user, $conversation);

        return $conversation->fresh();
    }

    public function handoff(CrmConversation $conversation, User $agent, User $actor, ?string $reason = null): CrmConversation
    {
        if (! $agent->isStaff()) {
            throw new DomainException('Handoff target must be staff.', 422, 'invalid_handoff_target');
        }

        $fromMode = $conversation->ai_mode;
        $conversation->handoff_to = $agent->id;
        $conversation->handoff_at = now();
        $conversation->handoff_reason = $reason;
        $conversation->assigned_to = $agent->id;
        $conversation->ai_mode = AiReplyMode::HumanOnly->value;
        $conversation->save();

        $this->audit->record($conversation, 'handoff', $actor, $fromMode, AiReplyMode::HumanOnly->value, [
            'handoff_to' => $agent->id,
            'reason' => $reason,
        ]);
        $this->analytics->track('conversation.handoff', $conversation->user, $conversation, null, $conversation->channel, [
            'reason' => $reason,
        ]);

        CrmMessageEvent::query()->create([
            'crm_conversation_id' => $conversation->id,
            'event_type' => 'agent.handoff',
            'payload' => ['to' => $agent->id, 'reason' => $reason],
            'occurred_at' => now(),
        ]);

        return $conversation->fresh();
    }

    public function setAiMode(CrmConversation $conversation, AiReplyMode $mode, User $actor): CrmConversation
    {
        $from = $conversation->ai_mode;
        $conversation->ai_mode = $mode->value;
        $conversation->save();

        $this->audit->record($conversation, 'ai_mode_changed', $actor, $from, $mode->value);

        return $conversation->fresh();
    }

    public function findOrCreateByExternal(string $channel, string $externalThreadId, ?User $user = null): CrmConversation
    {
        $existing = CrmConversation::query()
            ->where('channel', $channel)
            ->where('external_thread_id', $externalThreadId)
            ->first();

        if ($existing) {
            return $existing;
        }

        return $this->start($user, [
            'channel' => $channel,
            'external_thread_id' => $externalThreadId,
        ]);
    }
}
