<?php

namespace App\Services\Tracking;

use App\Models\Setting;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Services\Tracking\Transports\TrackingTransportFactory;

/**
 * Admin readiness for GA4 / Meta — never returns secret values.
 * TRACK-LIVE-VERIFY: MOCKED / CONFIGURED / AUTHORIZED / LIVE_VERIFIED (never auto-verified).
 */
class TrackingSettingsService
{
    public const GROUP = 'tracking';

    public const KEY_TOGGLES = 'channel_enabled';

    public function __construct(
        private readonly TrackingTransportFactory $transportFactory,
        private readonly TrackingProviderReadinessService $readiness,
        private readonly ?AuditLogger $audit = null,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function overview(): array
    {
        $toggles = $this->toggles();
        $transport = (string) config('shopmind.tracking.transport', 'mock');
        $authorized = (bool) config('shopmind.tracking.live_calls_authorized', false);
        // LIVE_VERIFIED is never auto-claimed from env — ops evidence only (always false here).
        $liveVerified = false;
        $effective = $this->transportFactory->mode();
        $verification = $this->readiness->report();

        return [
            'transport' => $transport,
            'transport_is_mock' => $effective !== 'live',
            'effective_transport' => $effective,
            'live_calls_authorized' => $authorized,
            'live_verified' => $liveVerified,
            'live_verified_claim' => false,
            'accuracy_status' => 'UNVERIFIED',
            'readiness_state' => (string) $verification['readiness'],
            'verification' => $verification,
            'secrets_note' => 'Measurement secrets stay in server environment variables only. This screen never accepts or returns tokens.',
            'credential_env_names' => [
                'GA4_MEASUREMENT_ID',
                'GA4_API_SECRET',
                'META_PIXEL_ID',
                'META_CAPI_ACCESS_TOKEN',
                'META_CAPI_TEST_EVENT_CODE',
                'TRACKING_TRANSPORT',
                'TRACKING_LIVE_CALLS_AUTHORIZED',
            ],
            'live_verification_steps' => $verification['production_verification_checklist'],
            'channels' => [
                $this->channelStatus('ga4', $toggles['ga4'] ?? true, $transport, $authorized),
                $this->channelStatus('meta', $toggles['meta'] ?? true, $transport, $authorized),
            ],
            'purchase_rules' => [
                'cod' => (string) config('shopmind.tracking.cod_purchase_on', 'order_confirmed'),
                'online' => (string) config('shopmind.tracking.online_purchase_on', 'payment_captured'),
            ],
            'event_coverage' => $verification['event_coverage'],
            'blockers' => $verification['blockers'],
        ];
    }

    /**
     * Public storefront config — public IDs only.
     *
     * @return array<string, mixed>
     */
    public function publicConfig(): array
    {
        $toggles = $this->toggles();
        $ga4Id = (string) config('shopmind.tracking.ga4.measurement_id', '');
        $pixelId = (string) config('shopmind.tracking.meta.pixel_id', '');
        $effective = $this->transportFactory->mode();

        return [
            'transport_is_mock' => $effective !== 'live',
            'accuracy_status' => (string) config('shopmind.tracking.accuracy_status', 'UNVERIFIED'),
            'ga4' => [
                'enabled' => (bool) ($toggles['ga4'] ?? true),
                'measurement_id' => $ga4Id !== '' ? $ga4Id : null,
            ],
            'meta' => [
                'enabled' => (bool) ($toggles['meta'] ?? true),
                'pixel_id' => $pixelId !== '' ? $pixelId : null,
            ],
        ];
    }

    /**
     * @param  array{ga4?: bool, meta?: bool}  $toggles
     * @return array<string, mixed>
     */
    public function updateToggles(array $toggles, ?User $actor = null): array
    {
        $next = $this->toggles();
        foreach (['ga4', 'meta'] as $key) {
            if (array_key_exists($key, $toggles)) {
                $next[$key] = (bool) $toggles[$key];
            }
        }

        $row = Setting::query()->updateOrCreate(
            ['group' => self::GROUP, 'key' => self::KEY_TOGGLES],
            ['value' => $next],
        );

        if ($actor) {
            $this->audit?->record('tracking.settings.updated', $row, null, [
                'ga4_enabled' => $next['ga4'],
                'meta_enabled' => $next['meta'],
            ], $actor);
        }

        return $this->overview();
    }

    public function channelEnabled(string $channel): bool
    {
        $toggles = $this->toggles();
        $key = $channel === 'meta_capi' || $channel === 'meta_browser' ? 'meta' : $channel;

        return (bool) ($toggles[$key] ?? true);
    }

    /**
     * @return array{ga4: bool, meta: bool}
     */
    private function toggles(): array
    {
        $row = Setting::query()->where('group', self::GROUP)->where('key', self::KEY_TOGGLES)->first();
        $value = is_array($row?->value) ? $row->value : [];

        return [
            'ga4' => (bool) ($value['ga4'] ?? true),
            'meta' => (bool) ($value['meta'] ?? true),
        ];
    }

    private function globalReadinessState(string $transport, bool $authorized, bool $liveVerified): string
    {
        if ($liveVerified && $transport === 'live' && $authorized) {
            return 'live_verified';
        }
        if ($transport === 'live' && $authorized) {
            return 'authorized_live_unverified';
        }
        if ($transport === 'live' && ! $authorized) {
            return 'configured_awaiting_authorization';
        }

        return 'mocked';
    }

    /**
     * @return array<string, mixed>
     */
    private function channelStatus(
        string $code,
        bool $enabled,
        string $transport,
        bool $authorized,
        bool $liveVerified,
    ): array {
        if ($code === 'ga4') {
            $measurement = filled(config('shopmind.tracking.ga4.measurement_id'));
            $secret = filled(config('shopmind.tracking.ga4.api_secret'));
            $ready = $measurement && $secret;

            return [
                'code' => 'ga4',
                'label' => 'Google Analytics 4',
                'enabled' => $enabled,
                'measurement_id_configured' => $measurement,
                'api_secret_configured' => $secret,
                'credentials_ready' => $ready,
                'can_enable' => true,
                'readiness' => $this->channelReadiness($ready, $transport, $authorized, $liveVerified),
                'state' => $this->channelStateLabel($ready, $transport, $authorized, $liveVerified),
            ];
        }

        $pixel = filled(config('shopmind.tracking.meta.pixel_id'));
        $token = filled(config('shopmind.tracking.meta.access_token'));
        $ready = $pixel && $token;

        return [
            'code' => 'meta',
            'label' => 'Meta Pixel / CAPI',
            'enabled' => $enabled,
            'pixel_id_configured' => $pixel,
            'access_token_configured' => $token,
            'credentials_ready' => $ready,
            'can_enable' => true,
            'readiness' => $this->channelReadiness($ready, $transport, $authorized, $liveVerified),
            'state' => $this->channelStateLabel($ready, $transport, $authorized, $liveVerified),
        ];
    }

    private function channelReadiness(bool $credentialsReady, string $transport, bool $authorized, bool $liveVerified): string
    {
        if (! $credentialsReady) {
            return 'credentials_missing';
        }
        if ($liveVerified && $transport === 'live' && $authorized) {
            return 'live_verified';
        }
        if ($transport === 'live' && $authorized) {
            return 'authorized_unverified';
        }
        if ($transport === 'live') {
            return 'configured_not_authorized';
        }

        return 'configured_mocked';
    }

    private function channelStateLabel(bool $credentialsReady, string $transport, bool $authorized, bool $liveVerified): string
    {
        if (! $credentialsReady) {
            return 'unconfigured';
        }
        if ($liveVerified && $transport === 'live' && $authorized) {
            return 'live_verified';
        }
        if ($transport === 'live' && $authorized) {
            return 'authorized';
        }
        if ($credentialsReady && $transport !== 'live') {
            return 'configured';
        }
        if ($transport === 'live' && ! $authorized) {
            return 'configured';
        }

        return 'mocked';
    }
}
