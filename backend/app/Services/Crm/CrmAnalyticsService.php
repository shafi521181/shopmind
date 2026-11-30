<?php

namespace App\Services\Crm;

use App\Models\CrmAnalyticsEvent;
use App\Models\CrmConversation;
use App\Models\SupportTicket;
use App\Models\User;

class CrmAnalyticsService
{
    /**
     * @param  array<string, mixed>  $properties
     */
    public function track(
        string $eventName,
        ?User $user = null,
        ?CrmConversation $conversation = null,
        ?SupportTicket $ticket = null,
        ?string $channel = null,
        array $properties = [],
    ): CrmAnalyticsEvent {
        return CrmAnalyticsEvent::query()->create([
            'event_name' => $eventName,
            'user_id' => $user?->id,
            'crm_conversation_id' => $conversation?->id,
            'support_ticket_id' => $ticket?->id,
            'channel' => $channel ?? $conversation?->channel,
            'properties' => $properties,
            'occurred_at' => now(),
        ]);
    }
}
