<?php

namespace App\Services\Ai;

use App\Models\AiSession;
use App\Models\User;
use App\Services\Crm\TicketService;

/**
 * Route shopping/support intents to human tickets — escalation always available.
 */
class SupportRoutingService
{
    public function __construct(
        private readonly TicketService $tickets,
        private readonly AiSessionService $sessions,
        private readonly AiUsageMonitor $usage,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function route(AiSession $session, string $reason, ?User $user = null): array
    {
        $email = $user?->email ?? 'guest-ai@shopmind.local';
        $ticket = $this->tickets->create($user, [
            'email' => $email,
            'subject' => 'AI escalation: '.$session->session_token,
            'body' => 'Customer requested human help from AI session. Reason: '.$reason,
            'channel' => 'ai_escalation',
            'priority' => 'high',
            'category' => 'ai_handoff',
        ]);

        $session->status = 'escalated';
        $session->escalated_at = now();
        $session->escalation_reason = $reason;
        $session->escalated_ticket_id = $ticket->id;
        $session->save();

        $this->sessions->appendMessage(
            $session,
            'system',
            'Escalated to human support ticket '.$ticket->ticket_number,
            ['ticket_id' => $ticket->id],
        );

        $this->usage->log(
            'ai.escalate',
            $session->provider,
            (bool) $session->is_sandbox,
            'ok',
            $session,
            $user,
            null,
            null,
            null,
            false,
            false,
            ['ticket_number' => $ticket->ticket_number],
        );

        return [
            'escalated' => true,
            'ticket_number' => $ticket->ticket_number,
            'ticket_id' => $ticket->id,
            'session_status' => $session->status,
            'message' => 'A human agent can continue from this ticket. AI will not place orders or payments.',
        ];
    }
}
