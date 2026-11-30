<?php

namespace App\Services\Mail;

use App\Exceptions\DomainException;

/**
 * Validates outbound mail identity before any transport attempt (MAIL-LIVE).
 */
class MailMessageValidator
{
    /**
     * @param  array{subject?: string, body?: string, from_address?: string|null, from_name?: string|null}  $message
     */
    public function assertSendable(string $to, array $message): void
    {
        $email = strtolower(trim($to));
        if ($email === '' || ! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new DomainException('Recipient email is invalid.', 422, 'invalid_recipient');
        }

        $subject = trim((string) ($message['subject'] ?? ''));
        if ($subject === '') {
            throw new DomainException('Email subject is required.', 422, 'invalid_subject');
        }

        $body = (string) ($message['body'] ?? '');
        if (trim($body) === '') {
            throw new DomainException('Email body is required.', 422, 'invalid_body');
        }

        $from = trim((string) ($message['from_address'] ?? config('mail.from.address', '')));
        if ($from === '' || ! filter_var($from, FILTER_VALIDATE_EMAIL)) {
            throw new DomainException('Sender From address is not configured.', 422, 'invalid_sender');
        }
    }
}
