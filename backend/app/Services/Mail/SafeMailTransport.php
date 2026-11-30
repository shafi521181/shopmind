<?php

namespace App\Services\Mail;

use App\Exceptions\DomainException;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Throwable;

/**
 * Shared mock-default SMTP gate for marketing streams (MAIL-LIVE).
 * Never opens SMTP unless stream transport=smtp, stream authorized, global mail auth,
 * and Laravel mailer is not log/array. LIVE delivery accuracy remains UNVERIFIED.
 */
class SafeMailTransport
{
    public function __construct(
        private readonly MailMessageValidator $validator,
    ) {}

    /**
     * @param  'campaign'|'abandoned_cart'  $stream
     */
    public function mode(string $stream): string
    {
        [$wantsSmtp, $streamAuthorized] = match ($stream) {
            'campaign' => [
                (string) config('shopmind.crm.campaigns.transport', 'mock') === 'smtp',
                (bool) config('shopmind.crm.campaigns.live_sends_authorized', false),
            ],
            'abandoned_cart' => [
                (string) config('shopmind.abandoned_cart.transport', 'mock') === 'smtp',
                (bool) config('shopmind.abandoned_cart.live_sends_authorized', false),
            ],
            default => [false, false],
        };

        $globalAuthorized = (bool) config('shopmind.mail.live_sends_authorized', false);
        $mailerReady = $this->smtpMailerConfigured();

        return ($wantsSmtp && $streamAuthorized && $globalAuthorized && $mailerReady) ? 'smtp' : 'mock';
    }

    public function smtpMailerConfigured(): bool
    {
        $mailer = strtolower((string) config('mail.default', 'log'));
        if (in_array($mailer, ['log', 'array'], true)) {
            return false;
        }

        return filled(config('mail.mailers.smtp.host'))
            && filled(config('mail.from.address'));
    }

    /**
     * @param  'campaign'|'abandoned_cart'  $stream
     * @param  array{subject: string, body: string, context?: array<string, mixed>}  $message
     * @return array{mode: string, message_id: string, accepted: bool, attempts: int, error?: string}
     */
    public function send(string $stream, string $to, array $message): array
    {
        $fromAddress = (string) config('mail.from.address', '');
        $fromName = (string) config('mail.from.name', '');
        $this->validator->assertSendable($to, [
            'subject' => $message['subject'] ?? '',
            'body' => $message['body'] ?? '',
            'from_address' => $fromAddress,
            'from_name' => $fromName,
        ]);

        $mode = $this->mode($stream);
        $prefix = $stream === 'campaign' ? 'crmc_' : 'acr_';
        $messageId = $prefix.Str::lower(Str::random(16));
        $context = is_array($message['context'] ?? null) ? $message['context'] : [];

        if ($mode === 'mock') {
            Log::info($stream.'_mock_mail', $this->safeLogContext($to, $messageId, $message['subject'], $context));

            return [
                'mode' => 'mock',
                'message_id' => $messageId,
                'accepted' => true,
                'attempts' => 1,
            ];
        }

        $maxAttempts = max(1, (int) config('shopmind.mail.max_attempts', 3));
        $backoff = config('shopmind.mail.retry_backoff_ms', [200, 500, 1000]);
        $attempts = 0;
        $lastError = 'no_attempt';

        for ($i = 0; $i < $maxAttempts; $i++) {
            $attempts++;
            try {
                Mail::raw($message['body'], function ($mail) use ($to, $message, $fromAddress, $fromName): void {
                    $mail->to($to)
                        ->from($fromAddress, $fromName !== '' ? $fromName : null)
                        ->subject($message['subject']);
                });

                Log::info($stream.'_smtp_mail_accepted', $this->safeLogContext($to, $messageId, $message['subject'], $context + [
                    'attempts' => $attempts,
                    'accuracy_status' => 'UNVERIFIED',
                ]));

                return [
                    'mode' => 'smtp',
                    'message_id' => $messageId,
                    'accepted' => true,
                    'attempts' => $attempts,
                ];
            } catch (Throwable $e) {
                $lastError = $this->classifyFailure($e);
                $delay = (int) ($backoff[$i] ?? end($backoff) ?: 500);
                if ($i < $maxAttempts - 1 && $delay > 0) {
                    usleep($delay * 1000);
                }
                if ($this->isHardReject($lastError)) {
                    break;
                }
            }
        }

        Log::warning($stream.'_smtp_mail_failed', $this->safeLogContext($to, $messageId, $message['subject'], $context + [
            'attempts' => $attempts,
            'error_class' => $lastError,
        ]));

        return [
            'mode' => 'smtp',
            'message_id' => $messageId,
            'accepted' => false,
            'attempts' => $attempts,
            'error' => $lastError,
        ];
    }

    /**
     * @param  array<string, mixed>  $context
     * @return array<string, mixed>
     */
    private function safeLogContext(string $to, string $messageId, string $subject, array $context): array
    {
        $safe = [
            'to_hash' => hash('sha256', strtolower(trim($to))),
            'message_id' => $messageId,
            'subject' => Str::limit($subject, 120),
        ];

        foreach ($context as $key => $value) {
            $k = Str::lower((string) $key);
            if (str_contains($k, 'password') || str_contains($k, 'token') || str_contains($k, 'secret')
                || str_contains($k, 'email') || str_contains($k, 'phone') || str_contains($k, 'recipient')) {
                continue;
            }
            if (is_scalar($value) || $value === null) {
                $safe[$key] = $value;
            }
        }

        return $safe;
    }

    private function classifyFailure(Throwable $e): string
    {
        $msg = Str::lower($e->getMessage());
        if (str_contains($msg, 'timeout') || str_contains($msg, 'timed out') || str_contains($msg, 'connection')) {
            return 'timeout_or_connection';
        }
        if (str_contains($msg, 'auth') || str_contains($msg, 'credential') || str_contains($msg, '535')) {
            return 'smtp_auth_rejected';
        }
        if (str_contains($msg, 'relay') || str_contains($msg, '550') || str_contains($msg, '553')) {
            return 'smtp_rejected';
        }

        return 'smtp_failed';
    }

    private function isHardReject(string $class): bool
    {
        return in_array($class, ['smtp_auth_rejected', 'smtp_rejected'], true);
    }

    /**
     * Refuses unauthorized live attempt (for tests / explicit checks).
     *
     * @param  'campaign'|'abandoned_cart'  $stream
     */
    public function assertLiveAllowed(string $stream): void
    {
        if ($this->mode($stream) === 'smtp') {
            return;
        }

        throw new DomainException(
            'Live SMTP delivery is blocked — mock/log transport remains active until authorized.',
            503,
            'mail_live_blocked',
        );
    }
}
