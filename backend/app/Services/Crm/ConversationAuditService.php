<?php

namespace App\Services\Crm;

use App\Models\ConversationAuditLog;
use App\Models\CrmConversation;
use App\Models\User;

class ConversationAuditService
{
    /**
     * @param  array<string, mixed>  $meta
     */
    public function record(
        CrmConversation $conversation,
        string $action,
        ?User $actor = null,
        ?string $from = null,
        ?string $to = null,
        array $meta = [],
    ): ConversationAuditLog {
        return ConversationAuditLog::query()->create([
            'crm_conversation_id' => $conversation->id,
            'actor_id' => $actor?->id,
            'action' => $action,
            'from_value' => $from,
            'to_value' => $to,
            'meta' => $meta !== [] ? $meta : null,
            'occurred_at' => now(),
        ]);
    }
}
