<?php

namespace App\Services\Tracking;

use App\Services\Tracking\Transports\TrackingTransportFactory;

/**
 * TRACK-LIVE-VERIFY — readiness without secrets or fabricated conversion claims.
 *
 * States (never auto LIVE_VERIFIED):
 * - MOCKED: mock transport / no credentials
 * - CONFIGURED: channel credentials present (not live acceptance)
 * - AUTHORIZED: TRACKING_TRANSPORT=live + TRACKING_LIVE_CALLS_AUTHORIZED
 * - LIVE_VERIFIED: reserved for witnessed DebugView / Test Events evidence
 */
class TrackingProviderReadinessService
{
    public const STATE_MOCKED = 'MOCKED';

    public const STATE_CONFIGURED = 'CONFIGURED';

    public const STATE_AUTHORIZED = 'AUTHORIZED';

    public const STATE_LIVE_VERIFIED = 'LIVE_VERIFIED';

    public function __construct(
        private readonly TrackingTransportFactory $transportFactory,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function report(): array
    {
        $transport = (string) config('shopmind.tracking.transport', 'mock');
        $authorized = (bool) config('shopmind.tracking.live_calls_authorized', false);
        $ga4Ready = $this->ga4Configured();
        $metaReady = $this->metaConfigured();
        $httpsOk = $this->httpsAppUrl();

        return [
            'live_verified_claim' => false,
            'accuracy_status' => 'UNVERIFIED',
            'transport' => $transport,
            'effective_transport' => $this->transportFactory->mode(),
            'live_calls_authorized' => $authorized,
            'https_app_url' => $httpsOk,
            'readiness' => $this->globalState($ga4Ready || $metaReady, $transport, $authorized),
            'channels' => [
                $this->channel('ga4', 'Google Analytics 4 (Measurement Protocol)', $ga4Ready, $transport, $authorized, [
                    'GA4_MEASUREMENT_ID',
                    'GA4_API_SECRET',
                    'GA4_MP_ENDPOINT',
                ]),
                $this->channel('meta', 'Meta Pixel / Conversions API', $metaReady, $transport, $authorized, [
                    'META_PIXEL_ID',
                    'META_CAPI_ACCESS_TOKEN',
                    'META_CAPI_TEST_EVENT_CODE',
                    'META_GRAPH_VERSION',
                ]),
            ],
            'event_coverage' => $this->eventCoverage(),
            'purchase_rules' => [
                'cod' => (string) config('shopmind.tracking.cod_purchase_on', 'order_confirmed'),
                'online' => (string) config('shopmind.tracking.online_purchase_on', 'payment_captured'),
                'currency' => 'BDT',
                'shared_event_id' => 'sha256(purchase|{order_number}) for GA4 + Meta CAPI + browser Pixel',
                'dedupe' => 'TrackingDeliveryLog idempotency_key channel|event|event_id; sent/skipped never re-fire',
            ],
            'blockers' => $this->blockers($ga4Ready, $metaReady, $transport, $authorized, $httpsOk),
            'production_verification_checklist' => $this->productionChecklist(),
            'notes' => [
                'MOCKED ≠ LIVE VERIFIED. Http::fake contracts are not DebugView / Test Events acceptance.',
                'CONFIGURED means credentials exist in server env — not that conversions matched.',
                'AUTHORIZED requires TRACKING_TRANSPORT=live and TRACKING_LIVE_CALLS_AUTHORIZED.',
                'LIVE_VERIFIED is only claimed after witnessed GA4 DebugView + Meta Test Events + event_id match — currently false.',
                'Consent gates analytics (GA4) and advertising (Meta) before dispatch.',
                'No emails/phones/payment tokens in payloads; Meta external_id is SHA-256 hashed.',
            ],
        ];
    }

    /**
     * @param  list<string>  $envKeys
     * @return array<string, mixed>
     */
    private function channel(
        string $code,
        string $label,
        bool $configured,
        string $transport,
        bool $authorized,
        array $envKeys,
    ): array {
        $state = self::STATE_MOCKED;
        if ($configured) {
            $state = self::STATE_CONFIGURED;
        }
        if ($configured && $transport === 'live' && $authorized) {
            $state = self::STATE_AUTHORIZED;
        }

        return [
            'code' => $code,
            'label' => $label,
            'readiness' => $state,
            'credentials_ready' => $configured,
            'authorized_for_live_calls' => $configured && $transport === 'live' && $authorized,
            'live_verified' => false,
            'credential_env_keys' => $envKeys,
        ];
    }

    private function globalState(bool $anyConfigured, string $transport, bool $authorized): string
    {
        if ($anyConfigured && $transport === 'live' && $authorized) {
            return self::STATE_AUTHORIZED;
        }
        if ($anyConfigured) {
            return self::STATE_CONFIGURED;
        }

        return self::STATE_MOCKED;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function eventCoverage(): array
    {
        return [
            ['event' => 'view_item', 'ga4' => 'view_item', 'meta' => 'ViewContent', 'status' => 'implemented', 'surface' => 'browser + server ack'],
            ['event' => 'view_item_list', 'ga4' => 'view_item_list', 'meta' => 'ViewContent', 'status' => 'implemented', 'surface' => 'browser + server ack'],
            ['event' => 'select_item', 'ga4' => 'select_item', 'meta' => 'ViewContent', 'status' => 'implemented', 'surface' => 'browser + server ack'],
            ['event' => 'add_to_cart', 'ga4' => 'add_to_cart', 'meta' => 'AddToCart', 'status' => 'implemented', 'surface' => 'browser + server ack'],
            ['event' => 'begin_checkout', 'ga4' => 'begin_checkout', 'meta' => 'InitiateCheckout', 'status' => 'implemented', 'surface' => 'browser + server ack'],
            ['event' => 'purchase', 'ga4' => 'purchase', 'meta' => 'Purchase', 'status' => 'implemented', 'surface' => 'server CAPI/MP; shared event_id'],
            ['event' => 'add_payment_info', 'ga4' => 'add_payment_info', 'meta' => 'AddPaymentInfo', 'status' => 'not_wired', 'surface' => 'optional funnel gap'],
            ['event' => 'refund', 'ga4' => 'refund', 'meta' => '—', 'status' => 'not_wired', 'surface' => 'optional post-purchase gap'],
        ];
    }

    /**
     * @return list<string>
     */
    private function blockers(bool $ga4, bool $meta, string $transport, bool $authorized, bool $https): array
    {
        $blockers = [];
        if (! $ga4) {
            $blockers[] = 'GA4_MEASUREMENT_ID / GA4_API_SECRET missing.';
        }
        if (! $meta) {
            $blockers[] = 'META_PIXEL_ID / META_CAPI_ACCESS_TOKEN missing.';
        }
        if ($transport !== 'live') {
            $blockers[] = 'TRACKING_TRANSPORT is mock (default) — live delivery inactive.';
        }
        if (! $authorized) {
            $blockers[] = 'TRACKING_LIVE_CALLS_AUTHORIZED is false.';
        }
        if (! $https) {
            $blockers[] = 'APP_URL is not HTTPS — required for production Pixel / consent / attribution trust.';
        }
        $blockers[] = 'Witnessed GA4 DebugView + Meta Test Events not completed — LIVE_VERIFIED remains false.';

        return $blockers;
    }

    /**
     * @return list<string>
     */
    private function productionChecklist(): array
    {
        return [
            '1. Place GA4_MEASUREMENT_ID + GA4_API_SECRET and META_PIXEL_ID + META_CAPI_ACCESS_TOKEN in server env only.',
            '2. Optionally set META_CAPI_TEST_EVENT_CODE for Meta Test Events tool.',
            '3. Confirm APP_URL is public HTTPS; storefront + API same-site consent cookies work.',
            '4. Keep TRACKING_TRANSPORT=mock until credentials exist; never paste secrets into Admin.',
            '5. Grant analytics + advertising consent on storefront; place sandbox COD order (confirm) and online order (capture).',
            '6. Assert TrackingDeliveryLog: one ga4 purchase + one meta_capi Purchase per order_number; identical event_id.',
            '7. Set TRACKING_LIVE_CALLS_AUTHORIZED=true and TRACKING_TRANSPORT=live on non-prod only.',
            '8. GA4 DebugView: confirm purchase with BDT value, transaction_id=order_number, matching event_id param.',
            '9. Meta Test Events: confirm Purchase with same event_id as browser Pixel (dedupe) and hashed external_id only.',
            '10. Re-dispatch / payment capture on COD must not create duplicate sent rows.',
            '11. Confirm delivery logs and Admin responses contain no api_secret, access tokens, emails, or phones.',
            '12. Ops sign-off evidence required before any LIVE_VERIFIED claim (not auto-set by this app).',
        ];
    }

    private function ga4Configured(): bool
    {
        return filled(config('shopmind.tracking.ga4.measurement_id'))
            && filled(config('shopmind.tracking.ga4.api_secret'));
    }

    private function metaConfigured(): bool
    {
        return filled(config('shopmind.tracking.meta.pixel_id'))
            && filled(config('shopmind.tracking.meta.access_token'));
    }

    private function httpsAppUrl(): bool
    {
        $url = (string) config('app.url', '');

        return str_starts_with(strtolower($url), 'https://');
    }
}
