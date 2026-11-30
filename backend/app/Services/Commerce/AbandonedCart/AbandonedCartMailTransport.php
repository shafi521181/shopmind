<?php

namespace App\Services\Commerce\AbandonedCart;

use App\Services\Mail\SafeMailTransport;

/**
 * ABANDON-1 / MAIL-LIVE recovery transport. Mock by default — never claims live mailbox proof.
 */
class AbandonedCartMailTransport
{
    public function __construct(
        private readonly SafeMailTransport $mail,
    ) {}

    public function mode(): string
    {
        return $this->mail->mode('abandoned_cart');
    }

    public function isMock(): bool
    {
        return $this->mode() === 'mock';
    }

    /**
     * @param  array{subject: string, body: string, recovery_url: string, cart_id: int, attempt: int}  $message
     * @return array{mode: string, message_id: string, accepted: bool, attempts?: int, error?: string}
     */
    public function send(string $to, array $message): array
    {
        return $this->mail->send('abandoned_cart', $to, [
            'subject' => $message['subject'],
            'body' => $message['body'],
            'context' => [
                'cart_id' => $message['cart_id'],
                'attempt' => $message['attempt'],
            ],
        ]);
    }
}
