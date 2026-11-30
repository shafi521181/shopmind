<?php

namespace App\Services\Crm;

use App\Exceptions\DomainException;
use App\Models\CrmConversation;
use App\Models\CrmMessage;
use Illuminate\Support\Carbon;

/**
 * Provider messaging-window rules for free-form social replies (CRM-LIVE).
 * WhatsApp / Messenger / Instagram: free-form text only within the care window
 * after the last customer inbound (default 24h). Template sends are not wired here.
 */
class MessagingWindowGuard
{
    /**
     * @param  array<string, mixed>  $options
     */
    public function assertOutboundAllowed(CrmConversation $conversation, array $options = []): void
    {
        $channel = (string) $conversation->channel;
        if (! in_array($channel, ['whatsapp', 'messenger', 'instagram'], true)) {
            return;
        }

        // Explicit template / tag messaging can bypass once implemented.
        if (! empty($options['bypass_messaging_window']) || ! empty($options['template_name'])) {
            return;
        }

        $hours = max(1, (int) config('shopmind.crm.messaging_window_hours', 24));
        $lastInbound = CrmMessage::query()
            ->where('crm_conversation_id', $conversation->id)
            ->where('direction', 'inbound')
            ->orderByDesc('id')
            ->value('created_at');

        $liveStrict = ! (bool) config('shopmind.crm.mock_transport', true)
            && (bool) config('shopmind.crm.live_sends_authorized', false);

        // Mock/sandbox may exercise adapters without an inbound; live free-form requires an open window.
        if ($lastInbound === null) {
            if ($liveStrict) {
                throw new DomainException(
                    'No customer inbound message in this thread — free-form social reply is outside the messaging window. Use an approved template when available.',
                    422,
                    'messaging_window_closed',
                );
            }

            return;
        }

        if (Carbon::parse($lastInbound)->lt(now()->subHours($hours))) {
            throw new DomainException(
                "Customer care messaging window ({$hours}h) has expired for this {$channel} conversation.",
                422,
                'messaging_window_closed',
            );
        }
    }
}
