<?php

namespace App\Services\Crm;

/**
 * CRM-LIVE — channel readiness without tokens or PII.
 *
 * States (LIVE_VERIFIED never auto-set):
 * - MOCKED: website / mock transport / no credentials
 * - CONFIGURED: channel credentials present
 * - AUTHORIZED: credentials + CRM_LIVE_SENDS_AUTHORIZED + CRM_MOCK_TRANSPORT=false
 * - LIVE_VERIFIED: reserved for witnessed Meta sandbox/live evidence
 */
class CrmChannelReadinessService
{
    public const STATE_MOCKED = 'MOCKED';

    public const STATE_CONFIGURED = 'CONFIGURED';

    public const STATE_AUTHORIZED = 'AUTHORIZED';

    public const STATE_LIVE_VERIFIED = 'LIVE_VERIFIED';

    public function __construct(
        private readonly ChannelProviderManager $channels,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function report(): array
    {
        $mock = (bool) config('shopmind.crm.mock_transport', true);
        $sendsAuthorized = (bool) config('shopmind.crm.live_sends_authorized', false);
        $autoAuthorized = (bool) config('shopmind.crm.live_auto_replies_authorized', false);
        $https = $this->httpsAppUrl();

        return [
            'live_verified_claim' => false,
            'accuracy_status' => 'UNVERIFIED',
            'mock_transport' => $mock,
            'live_sends_authorized' => $sendsAuthorized,
            'live_auto_replies_authorized' => $autoAuthorized,
            'https_app_url' => $https,
            'messaging_window_hours' => (int) config('shopmind.crm.messaging_window_hours', 24),
            'secrets_note' => 'Channel tokens stay in server env only. This payload never includes access tokens.',
            'channels' => [
                $this->websiteRow(),
                $this->whatsappRow($mock, $sendsAuthorized),
                $this->messengerRow($mock, $sendsAuthorized),
                $this->instagramRow($mock, $sendsAuthorized),
                $this->restrictedRow('linkedin', 'LinkedIn'),
                $this->restrictedRow('tiktok', 'TikTok'),
            ],
            'ai_modes' => [
                'automatic' => 'Preserved — social auto-send blocked unless CRM_LIVE_AUTO_REPLIES_AUTHORIZED',
                'approval_required' => 'Preserved — staff must approve suggestions',
                'human_only' => 'Preserved — no AI suggestions',
            ],
            'blockers' => $this->blockers($mock, $sendsAuthorized, $autoAuthorized, $https),
            'onboarding_checklist' => $this->onboardingChecklist(),
            'notes' => [
                'MOCKED ≠ LIVE VERIFIED. Http::fake / mock transport are not Meta App Review acceptance.',
                'CONFIGURED means credentials exist — not that messages were delivered.',
                'AUTHORIZED requires CRM_MOCK_TRANSPORT=false and CRM_LIVE_SENDS_AUTHORIZED=true.',
                'LIVE_VERIFIED requires witnessed sandbox send/receive + webhook proof — currently false.',
                'LinkedIn and TikTok remain UNAVAILABLE (provider restriction).',
                'Live Automatic AI replies on social stay disabled until separately authorized.',
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function websiteRow(): array
    {
        return [
            'code' => 'website',
            'label' => 'Website chat',
            'readiness' => self::STATE_MOCKED,
            'available' => true,
            'credentials_ready' => true,
            'authorized_for_live_sends' => false,
            'live_verified' => false,
            'capabilities' => config('shopmind.crm.channels.website.capabilities', ['chat', 'tickets']),
            'unsupported' => [],
            'restriction' => null,
            'credential_env_keys' => ['WEBSITE_CHAT_WEBHOOK_SECRET'],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function whatsappRow(bool $mock, bool $sendsAuthorized): array
    {
        $configured = $this->channelsConfigured('whatsapp');
        $state = $this->stateFor($configured, $mock, $sendsAuthorized);
        $provider = $this->channels->driver('whatsapp');

        return [
            'code' => 'whatsapp',
            'label' => 'WhatsApp Cloud API',
            'readiness' => $state,
            'available' => $provider->isAvailable(),
            'credentials_ready' => $configured,
            'authorized_for_live_sends' => $configured && ! $mock && $sendsAuthorized,
            'live_verified' => false,
            'capabilities' => $provider->capabilities(),
            'unsupported' => config('shopmind.crm.channels.whatsapp.unsupported', []),
            'restriction' => null,
            'credential_env_keys' => [
                'WHATSAPP_ENABLED',
                'WHATSAPP_ACCESS_TOKEN',
                'WHATSAPP_PHONE_NUMBER_ID',
                'WHATSAPP_APP_SECRET',
                'WHATSAPP_WEBHOOK_VERIFY_TOKEN',
                'WHATSAPP_WEBHOOK_SECRET',
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function messengerRow(bool $mock, bool $sendsAuthorized): array
    {
        $configured = $this->channelsConfigured('messenger');
        $state = $this->stateFor($configured, $mock, $sendsAuthorized);
        $provider = $this->channels->driver('messenger');

        return [
            'code' => 'messenger',
            'label' => 'Facebook Messenger',
            'readiness' => $state,
            'available' => $provider->isAvailable(),
            'credentials_ready' => $configured,
            'authorized_for_live_sends' => $configured && ! $mock && $sendsAuthorized,
            'live_verified' => false,
            'capabilities' => $provider->capabilities(),
            'unsupported' => config('shopmind.crm.channels.messenger.unsupported', []),
            'restriction' => null,
            'credential_env_keys' => [
                'MESSENGER_ENABLED',
                'MESSENGER_PAGE_ACCESS_TOKEN',
                'MESSENGER_PAGE_ID',
                'MESSENGER_APP_SECRET',
                'MESSENGER_WEBHOOK_VERIFY_TOKEN',
                'MESSENGER_WEBHOOK_SECRET',
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function instagramRow(bool $mock, bool $sendsAuthorized): array
    {
        $configured = $this->channelsConfigured('instagram');
        $state = $this->stateFor($configured, $mock, $sendsAuthorized);
        $provider = $this->channels->driver('instagram');

        return [
            'code' => 'instagram',
            'label' => 'Instagram Messaging',
            'readiness' => $state,
            'available' => $provider->isAvailable(),
            'credentials_ready' => $configured,
            'authorized_for_live_sends' => $configured && ! $mock && $sendsAuthorized,
            'live_verified' => false,
            'capabilities' => $provider->capabilities(),
            'unsupported' => config('shopmind.crm.channels.instagram.unsupported', []),
            'restriction' => null,
            'credential_env_keys' => [
                'INSTAGRAM_ENABLED',
                'INSTAGRAM_ACCESS_TOKEN',
                'INSTAGRAM_USER_ID',
                'INSTAGRAM_APP_SECRET',
                'INSTAGRAM_WEBHOOK_VERIFY_TOKEN',
                'INSTAGRAM_WEBHOOK_SECRET',
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function restrictedRow(string $code, string $label): array
    {
        $provider = $this->channels->driver($code);

        return [
            'code' => $code,
            'label' => $label,
            'readiness' => self::STATE_MOCKED,
            'available' => false,
            'credentials_ready' => false,
            'authorized_for_live_sends' => false,
            'live_verified' => false,
            'capabilities' => [],
            'unsupported' => config("shopmind.crm.channels.{$code}.unsupported", ['official_1to1_messaging_api']),
            'restriction' => config("shopmind.crm.channels.{$code}.restriction"),
            'credential_env_keys' => [],
            'provider_status' => 'UNAVAILABLE',
        ];
    }

    private function stateFor(bool $configured, bool $mock, bool $sendsAuthorized): string
    {
        if (! $configured) {
            return self::STATE_MOCKED;
        }
        if (! $mock && $sendsAuthorized) {
            return self::STATE_AUTHORIZED;
        }

        return self::STATE_CONFIGURED;
    }

    private function channelsConfigured(string $code): bool
    {
        return match ($code) {
            'whatsapp' => (bool) config('shopmind.crm.channels.whatsapp.enabled')
                && filled(config('shopmind.crm.channels.whatsapp.access_token'))
                && filled(config('shopmind.crm.channels.whatsapp.phone_number_id')),
            'messenger' => (bool) config('shopmind.crm.channels.messenger.enabled')
                && filled(config('shopmind.crm.channels.messenger.page_access_token'))
                && filled(config('shopmind.crm.channels.messenger.app_secret')),
            'instagram' => (bool) config('shopmind.crm.channels.instagram.enabled')
                && filled(config('shopmind.crm.channels.instagram.access_token')),
            default => false,
        };
    }

    /**
     * @return list<string>
     */
    private function blockers(bool $mock, bool $sendsAuthorized, bool $autoAuthorized, bool $https): array
    {
        $blockers = [];
        if ($mock) {
            $blockers[] = 'CRM_MOCK_TRANSPORT=true (default) — Graph HTTP not opened.';
        }
        if (! $sendsAuthorized) {
            $blockers[] = 'CRM_LIVE_SENDS_AUTHORIZED is false.';
        }
        if (! $autoAuthorized) {
            $blockers[] = 'CRM_LIVE_AUTO_REPLIES_AUTHORIZED is false (social Automatic stays pending).';
        }
        if (! $https) {
            $blockers[] = 'APP_URL is not HTTPS — required for Meta webhook registration.';
        }
        $blockers[] = 'Meta App Review / Business verification not witnessed — LIVE_VERIFIED remains false.';
        $blockers[] = 'LinkedIn and TikTok remain unavailable by provider restriction.';

        return $blockers;
    }

    /**
     * @return list<string>
     */
    private function onboardingChecklist(): array
    {
        return [
            '1. Create Meta App + Business portfolio; complete Business verification as required.',
            '2. Request WhatsApp Cloud API, Messenger, and/or Instagram Messaging permissions; complete App Review.',
            '3. Set server env tokens/secrets only (never Admin UI / NEXT_PUBLIC): see credential_env_keys per channel.',
            '4. Expose public HTTPS APP_URL webhooks: GET/POST /api/v1/webhooks/channels/{whatsapp|messenger|instagram}.',
            '5. Register hub verify tokens + app secrets; confirm Meta challenge handshake.',
            '6. Keep CRM_MOCK_TRANSPORT=true until sandbox send/receive + webhook duplicate/signature tests pass locally.',
            '7. Use Meta test numbers / Page / IG test accounts; place consented customer threads.',
            '8. Set CRM_LIVE_SENDS_AUTHORIZED=true and CRM_MOCK_TRANSPORT=false only for authorized sandbox drills.',
            '9. Keep CRM_LIVE_AUTO_REPLIES_AUTHORIZED=false unless product signs off Automatic social replies.',
            '10. Confirm 24h messaging window + consent gates; no duplicate CRM messages on webhook replay.',
            '11. Ops sign-off evidence required before any LIVE_VERIFIED claim (app never auto-sets it).',
        ];
    }

    private function httpsAppUrl(): bool
    {
        return str_starts_with(strtolower((string) config('app.url', '')), 'https://');
    }
}
