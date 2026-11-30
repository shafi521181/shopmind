<?php

namespace App\Services\Payments;

/**
 * PAY-LIVE-1 — provider readiness without exposing secrets.
 *
 * States:
 * - MOCKED: local/sandbox adapter path; no merchant credentials required
 * - CONFIGURED: required env credentials present (not a live acceptance claim)
 * - AUTHORIZED: ops explicitly authorized live/sandbox provider calls via env flag
 * - LIVE_VERIFIED: reserved for post–authorized sandbox/live E2E evidence (never auto-set)
 */
class PaymentProviderReadinessService
{
    public const STATE_MOCKED = 'MOCKED';

    public const STATE_CONFIGURED = 'CONFIGURED';

    public const STATE_AUTHORIZED = 'AUTHORIZED';

    public const STATE_LIVE_VERIFIED = 'LIVE_VERIFIED';

    public function __construct(
        private readonly PaymentSettingsService $settings,
    ) {}

    /**
     * @return array{
     *   currency_settlement: string,
     *   default_provider: string,
     *   live_verified_claim: false,
     *   providers: list<array<string, mixed>>,
     *   onboarding: array<string, mixed>,
     *   notes: list<string>
     * }
     */
    public function report(): array
    {
        return [
            'currency_settlement' => 'BDT',
            'default_provider' => (string) config('shopmind.payments.default_provider', 'sandbox'),
            // Never auto-claim LIVE VERIFIED — requires human-authorized sandbox/live E2E evidence.
            'live_verified_claim' => false,
            'providers' => [
                $this->sandboxRow(),
                $this->codRow(),
                $this->sslCommerzRow(),
                $this->bkashRow(),
            ],
            'onboarding' => $this->onboardingChecklist(),
            'notes' => [
                'MOCKED ≠ LIVE VERIFIED. Mocked HTTP contract tests are not merchant sandbox acceptance.',
                'CONFIGURED means credentials are present in server env — not that payments were tested.',
                'AUTHORIZED requires PAYMENT_*_LIVE_CALLS_AUTHORIZED (or provider-specific) flags — still not LIVE VERIFIED.',
                'LIVE_VERIFIED is only set after an authorized sandbox/live E2E report with evidence — currently false.',
                'bKash create payment mode remains UNVERIFIED (code uses 0001; some docs cite 0011) until merchant confirmation.',
                'Settlement currency is BDT. COD path is independent of online gateways.',
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function sandboxRow(): array
    {
        return [
            'code' => 'sandbox',
            'label' => 'ShopMind Sandbox',
            'readiness' => self::STATE_MOCKED,
            'credentials_ready' => true,
            'enabled' => true,
            'sandbox_mode' => true,
            'authorized_for_live_calls' => false,
            'live_verified' => false,
            'blockers' => [],
            'callback_paths' => [],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function codRow(): array
    {
        return [
            'code' => 'cod',
            'label' => 'Cash on Delivery',
            'readiness' => self::STATE_CONFIGURED,
            'credentials_ready' => true,
            'enabled' => $this->settings->isMethodEnabled('cod'),
            'sandbox_mode' => false,
            'authorized_for_live_calls' => false,
            'live_verified' => false,
            'blockers' => [],
            'callback_paths' => [],
            'notes' => ['Offline collection via CodService — never marks online gateways paid.'],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function sslCommerzRow(): array
    {
        $configured = $this->settings->credentialsReady('sslcommerz');
        $authorized = $this->isAuthorized('sslcommerz');
        $sandbox = (bool) config('shopmind.payments.sslcommerz.sandbox', true);
        $enabled = $this->settings->isMethodEnabled('sslcommerz');
        $api = rtrim((string) config('app.url'), '/').'/api/v1';

        $readiness = self::STATE_MOCKED;
        if ($configured) {
            $readiness = self::STATE_CONFIGURED;
        }
        if ($configured && $authorized) {
            $readiness = self::STATE_AUTHORIZED;
        }

        $blockers = [];
        if (! $configured) {
            $blockers[] = 'credentials_missing';
        }
        if (! $authorized) {
            $blockers[] = 'live_calls_not_authorized';
        }
        if ($sandbox) {
            $blockers[] = 'sandbox_mode_flag';
        }
        if (! $this->appUrlLooksHttps()) {
            $blockers[] = 'https_app_url_required_for_ipn';
        }
        $blockers[] = 'sandbox_e2e_unverified';
        $blockers[] = 'live_production_unverified';

        return [
            'code' => 'sslcommerz',
            'label' => 'Card / SSLCommerz',
            'readiness' => $readiness,
            'credentials_ready' => $configured,
            'enabled' => $enabled,
            'sandbox_mode' => $sandbox,
            'authorized_for_live_calls' => $authorized,
            'live_verified' => false,
            'hosts' => [
                'sandbox' => 'https://sandbox.sslcommerz.com',
                'live' => 'https://securepay.sslcommerz.com',
            ],
            'callback_paths' => [
                'success' => $api.'/payments/callbacks/sslcommerz/success',
                'fail' => $api.'/payments/callbacks/sslcommerz/fail',
                'cancel' => $api.'/payments/callbacks/sslcommerz/cancel',
                'ipn' => $api.'/webhooks/payments/sslcommerz',
            ],
            'required_env' => [
                'SSLCOMMERZ_ENABLED',
                'SSLCOMMERZ_STORE_ID',
                'SSLCOMMERZ_STORE_PASSWORD',
                'SSLCOMMERZ_SANDBOX',
                'PAYMENT_SSLCOMMERZ_LIVE_CALLS_AUTHORIZED',
            ],
            'blockers' => $blockers,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function bkashRow(): array
    {
        $configured = $this->settings->credentialsReady('bkash');
        $authorized = $this->isAuthorized('bkash');
        $sandbox = (bool) config('shopmind.payments.bkash.sandbox', true);
        $enabled = $this->settings->isMethodEnabled('bkash');
        $api = rtrim((string) config('app.url'), '/').'/api/v1';
        $mode = (string) config('shopmind.payments.bkash.create_mode', '0001');

        $readiness = self::STATE_MOCKED;
        if ($configured) {
            $readiness = self::STATE_CONFIGURED;
        }
        if ($configured && $authorized) {
            $readiness = self::STATE_AUTHORIZED;
        }

        $blockers = [];
        if (! $configured) {
            $blockers[] = 'credentials_missing';
        }
        if (! $authorized) {
            $blockers[] = 'live_calls_not_authorized';
        }
        if ($sandbox) {
            $blockers[] = 'sandbox_mode_flag';
        }
        if (! $this->appUrlLooksHttps()) {
            $blockers[] = 'https_app_url_required_for_callback';
        }
        $blockers[] = 'bkash_create_mode_unverified';
        $blockers[] = 'sandbox_e2e_unverified';
        $blockers[] = 'live_production_unverified';

        return [
            'code' => 'bkash',
            'label' => 'bKash',
            'readiness' => $readiness,
            'credentials_ready' => $configured,
            'enabled' => $enabled,
            'sandbox_mode' => $sandbox,
            'authorized_for_live_calls' => $authorized,
            'live_verified' => false,
            'create_mode' => $mode,
            'create_mode_status' => 'UNVERIFIED',
            'hosts' => [
                'sandbox' => 'https://tokenized.sandbox.bka.sh/v1.2.0-beta',
                'live' => 'https://tokenized.pay.bka.sh/v1.2.0-beta',
            ],
            'callback_paths' => [
                'callback' => $api.'/payments/callbacks/bkash',
            ],
            'required_env' => [
                'BKASH_ENABLED',
                'BKASH_APP_KEY',
                'BKASH_APP_SECRET',
                'BKASH_USERNAME',
                'BKASH_PASSWORD',
                'BKASH_SANDBOX',
                'PAYMENT_BKASH_LIVE_CALLS_AUTHORIZED',
            ],
            'blockers' => $blockers,
        ];
    }

    private function isAuthorized(string $code): bool
    {
        $specific = match ($code) {
            'sslcommerz' => (bool) config('shopmind.payments.sslcommerz.live_calls_authorized', false),
            'bkash' => (bool) config('shopmind.payments.bkash.live_calls_authorized', false),
            default => false,
        };
        $global = (bool) config('shopmind.payments.live_calls_authorized', false);

        return $specific || $global;
    }

    private function appUrlLooksHttps(): bool
    {
        $url = (string) config('app.url', '');

        return str_starts_with(strtolower($url), 'https://');
    }

    /**
     * @return array<string, mixed>
     */
    private function onboardingChecklist(): array
    {
        $api = rtrim((string) config('app.url'), '/').'/api/v1';

        return [
            'settlement_currency' => 'BDT',
            'https_required' => true,
            'app_url_https' => $this->appUrlLooksHttps(),
            'merchant_steps' => [
                'Obtain SSLCommerz and/or bKash merchant sandbox credentials from the provider portal.',
                'Set server env secrets only (never NEXT_PUBLIC_* / VITE_* / Admin forms).',
                'Register SSLCommerz IPN + success/fail/cancel URLs pointing at public HTTPS APP_URL.',
                'Register bKash callback URL on public HTTPS APP_URL.',
                'Keep SSLCOMMERZ_SANDBOX=true and BKASH_SANDBOX=true until sandbox E2E is evidenced.',
                'Set PAYMENT_*_LIVE_CALLS_AUTHORIZED only when ops explicitly authorizes outbound provider calls.',
                'Run authorized sandbox E2E (initiate → pay → IPN/execute → paid; fail/cancel; refund) before claiming LIVE VERIFIED.',
                'Do not set *_SANDBOX=false (production) until REL-FINAL + written go-live.',
            ],
            'sslcommerz_urls_to_register' => [
                'ipn' => $api.'/webhooks/payments/sslcommerz',
                'success' => $api.'/payments/callbacks/sslcommerz/success',
                'fail' => $api.'/payments/callbacks/sslcommerz/fail',
                'cancel' => $api.'/payments/callbacks/sslcommerz/cancel',
            ],
            'bkash_urls_to_register' => [
                'callback' => $api.'/payments/callbacks/bkash',
            ],
            'bkash_mode_note' => 'Code defaults create mode 0001. Confirm with bKash merchant docs/support whether 0011 is required for your product — currently UNVERIFIED.',
        ];
    }
}
