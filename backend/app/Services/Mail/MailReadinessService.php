<?php

namespace App\Services\Mail;

/**
 * MAIL-LIVE — Admin readiness without passwords, tokens, or customer PII.
 *
 * States (LIVE_VERIFIED never auto-set):
 * - MOCKED: log/mock transport
 * - CONFIGURED: SMTP host + from present (Laravel mail)
 * - AUTHORIZED: configured + MAIL_LIVE_SENDS_AUTHORIZED + stream smtp flags
 * - LIVE_VERIFIED: reserved for witnessed mailbox evidence
 */
class MailReadinessService
{
    public const STATE_MOCKED = 'MOCKED';

    public const STATE_CONFIGURED = 'CONFIGURED';

    public const STATE_AUTHORIZED = 'AUTHORIZED';

    public const STATE_LIVE_VERIFIED = 'LIVE_VERIFIED';

    public function __construct(
        private readonly SafeMailTransport $transport,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function report(): array
    {
        $mailer = (string) config('mail.default', 'log');
        $smtpConfigured = $this->transport->smtpMailerConfigured();
        $globalAuth = (bool) config('shopmind.mail.live_sends_authorized', false);
        $https = str_starts_with(strtolower((string) config('app.url', '')), 'https://');
        $queue = (string) config('queue.default', 'sync');

        $campaignMode = $this->transport->mode('campaign');
        $abandonMode = $this->transport->mode('abandoned_cart');

        return [
            'live_verified_claim' => false,
            'accuracy_status' => 'UNVERIFIED',
            'secrets_note' => 'SMTP passwords and tokens stay in server env only. This payload never includes MAIL_PASSWORD or customer emails.',
            'laravel_mailer' => in_array($mailer, ['log', 'array'], true) ? $mailer : 'smtp_or_other',
            'smtp_host_configured' => filled(config('mail.mailers.smtp.host')),
            'from_configured' => filled(config('mail.from.address')),
            'live_sends_authorized' => $globalAuth,
            'https_app_url' => $https,
            'queue_connection' => $queue,
            'bounce_complaint_webhooks' => [
                'implemented' => (bool) config('shopmind.mail.bounce_webhooks_implemented', false),
                'note' => 'No ESP bounce/complaint webhook contract in-repo. crm_email_suppressions supports bounced/unsubscribed for manual/ops; do not invent provider feeds.',
            ],
            'streams' => [
                $this->streamRow(
                    'transactional',
                    'Transactional notifications',
                    'order/payment/returns/auth — not gated by marketing_email consent',
                    self::STATE_MOCKED,
                    'log',
                    false,
                ),
                $this->streamRow(
                    'campaign',
                    'CRM email campaigns',
                    'Requires marketing_email consent + suppression checks',
                    $this->stateFor($smtpConfigured, $campaignMode === 'smtp', $globalAuth && (bool) config('shopmind.crm.campaigns.live_sends_authorized', false)),
                    $campaignMode,
                    true,
                ),
                $this->streamRow(
                    'abandoned_cart',
                    'Abandoned cart recovery',
                    'Requires marketing_email consent; suppresses converted/empty/expired',
                    $this->stateFor($smtpConfigured, $abandonMode === 'smtp', $globalAuth && (bool) config('shopmind.abandoned_cart.live_sends_authorized', false)),
                    $abandonMode,
                    true,
                ),
            ],
            'credential_env_keys' => config('shopmind.mail.credential_env_keys', []),
            'blockers' => $this->blockers($smtpConfigured, $globalAuth, $https, $queue, $mailer),
            'onboarding_checklist' => $this->onboardingChecklist(),
            'notes' => [
                'MOCKED ≠ LIVE VERIFIED. Log/array mailers and Http::fake are not mailbox proof.',
                'Transactional mail does not use marketing consent; campaigns and recovery do.',
                'LIVE_VERIFIED requires witnessed authorized SMTP delivery evidence — currently false.',
                'Unsubscribe + consent audit remain first-party (CRM-CAMP-1).',
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function streamRow(
        string $code,
        string $label,
        string $consent_note,
        string $readiness,
        string $transport_mode,
        bool $marketing,
    ): array {
        return [
            'code' => $code,
            'label' => $label,
            'readiness' => $readiness,
            'transport_mode' => $transport_mode,
            'marketing' => $marketing,
            'consent_note' => $consent_note,
            'live_verified' => false,
        ];
    }

    private function stateFor(bool $configured, bool $streamSmtpActive, bool $streamAuthFlag): string
    {
        if ($streamSmtpActive) {
            return self::STATE_AUTHORIZED;
        }
        if ($configured && $streamAuthFlag) {
            // Auth flags on but mailer still mock/log → CONFIGURED (not yet authorized path)
            return self::STATE_CONFIGURED;
        }
        if ($configured) {
            return self::STATE_CONFIGURED;
        }

        return self::STATE_MOCKED;
    }

    /**
     * @return list<string>
     */
    private function blockers(bool $smtpConfigured, bool $globalAuth, bool $https, string $queue, string $mailer): array
    {
        $blockers = [];
        if (in_array($mailer, ['log', 'array'], true)) {
            $blockers[] = 'MAIL_MAILER is log/array — default mock-safe transport.';
        }
        if (! $smtpConfigured) {
            $blockers[] = 'Laravel mailer is not ready for live SMTP (need MAIL_MAILER=smtp + host + From).';
        }
        if (! $globalAuth) {
            $blockers[] = 'MAIL_LIVE_SENDS_AUTHORIZED is false.';
        }
        if (! (bool) config('shopmind.crm.campaigns.live_sends_authorized', false)) {
            $blockers[] = 'CRM_CAMPAIGN_LIVE_SENDS_AUTHORIZED is false.';
        }
        if (! (bool) config('shopmind.abandoned_cart.live_sends_authorized', false)) {
            $blockers[] = 'ABANDONED_CART_LIVE_SENDS_AUTHORIZED is false.';
        }
        if ($queue === 'sync') {
            $blockers[] = 'QUEUE_CONNECTION=sync — prefer database/redis workers for campaign/recovery jobs.';
        }
        if (! $https) {
            $blockers[] = 'APP_URL is not HTTPS — recommended for signed unsubscribe + production mail links.';
        }
        $blockers[] = 'SPF / DKIM / DMARC DNS not verified in-app — ops checklist only.';
        $blockers[] = 'Bounce/complaint ESP webhooks not implemented.';
        $blockers[] = 'LIVE_VERIFIED remains false until witnessed mailbox receipt.';

        return $blockers;
    }

    /**
     * @return list<string>
     */
    private function onboardingChecklist(): array
    {
        return [
            '1. Provision SMTP mailbox (or ESP SMTP relay) with dedicated From domain.',
            '2. Publish SPF, DKIM, and DMARC DNS records for the sending domain.',
            '3. Set server env only: MAIL_MAILER=smtp, MAIL_HOST/PORT/USERNAME/PASSWORD, MAIL_FROM_*.',
            '4. Keep MAIL_LIVE_SENDS_AUTHORIZED=false until sandbox test messages are witnessed.',
            '5. Ensure QUEUE_CONNECTION=database or redis and workers are running for campaign/recovery jobs.',
            '6. Confirm signed unsubscribe URLs resolve over HTTPS (CRM campaigns).',
            '7. Authorize campaign stream: CRM_CAMPAIGN_TRANSPORT=smtp + CRM_CAMPAIGN_LIVE_SENDS_AUTHORIZED.',
            '8. Authorize recovery stream: ABANDONED_CART_MAIL_TRANSPORT=smtp + ABANDONED_CART_LIVE_SENDS_AUTHORIZED.',
            '9. Send consented test recipients only; verify no duplicates and consent revoke suppresses pending.',
            '10. Document bounce handling process (manual suppression until ESP webhook contract exists).',
            '11. Ops sign-off evidence required before any LIVE_VERIFIED claim (app never auto-sets it).',
        ];
    }
}
