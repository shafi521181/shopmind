<?php

namespace App\Services\Crm;

use App\Services\Mail\SafeMailTransport;

/**
 * CRM-CAMP-1 / MAIL-LIVE campaign transport. Mock by default — never claims live mailbox proof.
 */
class CrmCampaignMailTransport
{
    public function __construct(
        private readonly SafeMailTransport $mail,
    ) {}

    public function mode(): string
    {
        return $this->mail->mode('campaign');
    }

    public function isMock(): bool
    {
        return $this->mode() === 'mock';
    }

    /**
     * @param  array{subject: string, body: string, campaign_id: int, recipient_id: int, unsubscribe_url?: string}  $message
     * @return array{mode: string, message_id: string, accepted: bool, attempts?: int, error?: string}
     */
    public function send(string $to, array $message): array
    {
        return $this->mail->send('campaign', $to, [
            'subject' => $message['subject'],
            'body' => $message['body'],
            'context' => [
                'campaign_id' => $message['campaign_id'],
                'recipient_id' => $message['recipient_id'],
            ],
        ]);
    }
}
