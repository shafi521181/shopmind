<?php

namespace App\Services\Crm;

use App\Exceptions\DomainException;
use App\Models\SupportTicket;
use App\Models\TicketMessage;
use App\Models\User;
use App\Enums\MessageDeliveryStatus;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class TicketService
{
    public function __construct(
        private readonly CrmAnalyticsService $analytics,
        private readonly CustomerProfileService $profiles,
    ) {}

    /**
     * @param  array{email: string, subject: string, body: string, channel?: string, priority?: string, category?: string, order_id?: int}  $data
     */
    public function create(?User $customer, array $data): SupportTicket
    {
        return DB::transaction(function () use ($customer, $data) {
            $ticket = SupportTicket::query()->create([
                'ticket_number' => 'TKT-'.strtoupper(Str::random(10)),
                'user_id' => $customer?->id,
                'order_id' => $data['order_id'] ?? null,
                'email' => $data['email'],
                'subject' => $data['subject'],
                'status' => 'open',
                'priority' => $data['priority'] ?? 'normal',
                'channel' => $data['channel'] ?? 'web',
                'category' => $data['category'] ?? null,
                'sla_due_at' => now()->addHours((int) config('shopmind.crm.sla_hours', 24)),
            ]);

            TicketMessage::query()->create([
                'support_ticket_id' => $ticket->id,
                'user_id' => $customer?->id,
                'author_type' => 'customer',
                'body' => $data['body'],
                'delivery_status' => MessageDeliveryStatus::Recorded->value,
                'sent_at' => now(),
            ]);

            if ($customer) {
                $this->profiles->touchContacted($customer);
            }

            $this->analytics->track('ticket.created', $customer, null, $ticket, $ticket->channel);

            return $ticket->load('messages');
        });
    }

    public function assign(SupportTicket $ticket, User $assignee, User $actor): SupportTicket
    {
        if (! $assignee->isStaff()) {
            throw new DomainException('Assignee must be staff.', 422, 'invalid_assignee');
        }

        $ticket->assigned_to = $assignee->id;
        $ticket->save();

        $this->analytics->track('ticket.assigned', $ticket->user, null, $ticket, $ticket->channel, [
            'assigned_to' => $assignee->id,
            'actor_id' => $actor->id,
        ]);

        return $ticket->fresh(['messages', 'assignee']);
    }

    public function escalate(SupportTicket $ticket, User $to, User $actor, ?string $reason = null): SupportTicket
    {
        if (! $to->isStaff()) {
            throw new DomainException('Escalation target must be staff.', 422, 'invalid_escalation_target');
        }

        $ticket->escalated_to = $to->id;
        $ticket->escalated_at = now();
        $ticket->escalation_reason = $reason;
        $ticket->assigned_to = $to->id;
        $ticket->priority = $ticket->priority === 'urgent' ? 'urgent' : 'high';
        $ticket->save();

        TicketMessage::query()->create([
            'support_ticket_id' => $ticket->id,
            'user_id' => $actor->id,
            'author_type' => 'system',
            'body' => 'Ticket escalated to '.$to->name.($reason ? ': '.$reason : ''),
            'delivery_status' => MessageDeliveryStatus::Recorded->value,
            'is_internal' => true,
            'sent_at' => now(),
        ]);

        $this->analytics->track('ticket.escalated', $ticket->user, null, $ticket, $ticket->channel, [
            'escalated_to' => $to->id,
            'reason' => $reason,
        ]);

        return $ticket->fresh(['messages', 'assignee', 'escalationAssignee']);
    }

    public function addMessage(SupportTicket $ticket, User $actor, string $body, string $authorType, bool $internal = false): TicketMessage
    {
        if (in_array($ticket->status, ['closed'], true)) {
            throw new DomainException('Cannot message a closed ticket.', 422, 'ticket_closed');
        }

        $message = TicketMessage::query()->create([
            'support_ticket_id' => $ticket->id,
            'user_id' => $actor->id,
            'author_type' => $authorType,
            'body' => $body,
            'delivery_status' => MessageDeliveryStatus::Recorded->value,
            'is_internal' => $internal,
            'sent_at' => now(),
        ]);

        if ($authorType === 'staff' && $ticket->first_responded_at === null) {
            $ticket->first_responded_at = now();
            $ticket->status = $ticket->status === 'open' ? 'pending' : $ticket->status;
            $ticket->save();
        }

        return $message;
    }

    public function resolve(SupportTicket $ticket, User $actor): SupportTicket
    {
        $ticket->status = 'resolved';
        $ticket->resolved_at = now();
        $ticket->save();

        $this->analytics->track('ticket.resolved', $ticket->user, null, $ticket, $ticket->channel, [
            'actor_id' => $actor->id,
        ]);

        return $ticket->fresh();
    }

    public function close(SupportTicket $ticket, User $actor): SupportTicket
    {
        $ticket->status = 'closed';
        $ticket->closed_at = now();
        $ticket->save();

        $this->analytics->track('ticket.closed', $ticket->user, null, $ticket, $ticket->channel, [
            'actor_id' => $actor->id,
        ]);

        return $ticket->fresh();
    }
}
