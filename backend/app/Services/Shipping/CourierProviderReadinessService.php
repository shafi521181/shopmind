<?php

namespace App\Services\Shipping;

/**
 * SHIP-LIVE-1 — courier readiness without exposing secrets or PII.
 *
 * States:
 * - MOCKED: sandbox / fictional adapter; no merchant credentials required
 * - CONFIGURED: required env credentials present (not live acceptance)
 * - AUTHORIZED: ops set SHIPPING_* / PATHAO_* / STEADFAST_* LIVE_CALLS_AUTHORIZED
 * - LIVE_VERIFIED: reserved for human-authorized sandbox/live E2E evidence (never auto-set)
 */
class CourierProviderReadinessService
{
    public const STATE_MOCKED = 'MOCKED';

    public const STATE_CONFIGURED = 'CONFIGURED';

    public const STATE_AUTHORIZED = 'AUTHORIZED';

    public const STATE_LIVE_VERIFIED = 'LIVE_VERIFIED';

    /**
     * @return array<string, mixed>
     */
    public function report(): array
    {
        return [
            'default_provider' => (string) config('shopmind.shipping_providers.default', 'sandbox'),
            'live_verified_claim' => false,
            'global_live_calls_authorized' => (bool) config('shopmind.shipping_providers.live_calls_authorized', false),
            'providers' => [
                $this->sandboxRow(),
                $this->pathaoRow(),
                $this->steadfastRow(),
            ],
            'onboarding' => $this->onboardingChecklist(),
            'webhook_paths' => [
                'pathao' => '/api/v1/webhooks/shipping/pathao',
                'steadfast' => '/api/v1/webhooks/shipping/steadfast',
            ],
            'notes' => [
                'MOCKED ≠ LIVE VERIFIED. Http::fake contract tests are not merchant sandbox acceptance.',
                'CONFIGURED means credentials exist in server env — not that bookings were tested.',
                'AUTHORIZED requires SHIPPING_LIVE_CALLS_AUTHORIZED and/or PATHAO_/STEADFAST_ LIVE_CALLS_AUTHORIZED.',
                'LIVE_VERIFIED is only set after an authorized sandbox/live E2E report — currently false.',
                'Checkout shipping rates remain config/zone driven; courier booking is fulfillment-side only.',
                'Webhook payloads are signals only — status is re-fetched from provider status APIs.',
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
            'label' => 'ShopMind Sandbox Courier',
            'readiness' => self::STATE_MOCKED,
            'credentials_ready' => true,
            'enabled' => true,
            'sandbox_mode' => true,
            'authorized_for_live_calls' => false,
            'live_verified' => false,
            'blockers' => [],
            'notes' => ['Fictional tracking for local fulfillment drills.'],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function pathaoRow(): array
    {
        $configured = $this->pathaoConfigured();
        $authorized = $this->pathaoAuthorized();
        $blockers = [];
        if (! $configured) {
            $blockers[] = 'Missing PATHAO_ENABLED and/or merchant OAuth credentials / store mapping.';
        }
        if ($configured && ! $authorized) {
            $blockers[] = 'Credentials present but PATHAO_LIVE_CALLS_AUTHORIZED (or SHIPPING_LIVE_CALLS_AUTHORIZED) is false.';
        }
        if (! filled(config('shopmind.shipping_providers.pathao.webhook_secret'))) {
            $blockers[] = 'PATHAO_WEBHOOK_SECRET empty — webhook receiver disabled.';
        }
        if (! (bool) config('shopmind.shipping_providers.pathao.sandbox', true)) {
            $blockers[] = 'Production Pathao host selected — live E2E still UNVERIFIED.';
        }

        $state = self::STATE_MOCKED;
        if ($configured) {
            $state = self::STATE_CONFIGURED;
        }
        if ($configured && $authorized) {
            $state = self::STATE_AUTHORIZED;
        }

        return [
            'code' => 'pathao',
            'label' => 'Pathao Courier',
            'readiness' => $state,
            'credentials_ready' => $configured,
            'enabled' => (bool) config('shopmind.shipping_providers.pathao.enabled', false),
            'sandbox_mode' => (bool) config('shopmind.shipping_providers.pathao.sandbox', true),
            'authorized_for_live_calls' => $authorized,
            'live_verified' => false,
            'webhook_configured' => filled(config('shopmind.shipping_providers.pathao.webhook_secret')),
            'pickup_store_configured' => (int) config('shopmind.shipping_providers.pathao.store_id', 0) > 0
                || ((int) config('shopmind.shipping_providers.pathao.default_city_id', 0) > 0
                    && (int) config('shopmind.shipping_providers.pathao.default_zone_id', 0) > 0),
            'blockers' => $blockers,
            'credential_env_keys' => [
                'PATHAO_ENABLED',
                'PATHAO_CLIENT_ID',
                'PATHAO_CLIENT_SECRET',
                'PATHAO_USERNAME',
                'PATHAO_PASSWORD',
                'PATHAO_STORE_ID',
                'PATHAO_DEFAULT_CITY_ID',
                'PATHAO_DEFAULT_ZONE_ID',
                'PATHAO_SENDER_NAME',
                'PATHAO_SENDER_PHONE',
                'PATHAO_WEBHOOK_SECRET',
                'PATHAO_LIVE_CALLS_AUTHORIZED',
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function steadfastRow(): array
    {
        $configured = $this->steadfastConfigured();
        $authorized = $this->steadfastAuthorized();
        $blockers = [];
        if (! $configured) {
            $blockers[] = 'Missing STEADFAST_ENABLED and/or API key pair.';
        }
        if ($configured && ! $authorized) {
            $blockers[] = 'Credentials present but STEADFAST_LIVE_CALLS_AUTHORIZED (or SHIPPING_LIVE_CALLS_AUTHORIZED) is false.';
        }
        if (! filled(config('shopmind.shipping_providers.steadfast.webhook_token'))) {
            $blockers[] = 'STEADFAST_WEBHOOK_TOKEN empty — webhook receiver disabled.';
        }

        $state = self::STATE_MOCKED;
        if ($configured) {
            $state = self::STATE_CONFIGURED;
        }
        if ($configured && $authorized) {
            $state = self::STATE_AUTHORIZED;
        }

        return [
            'code' => 'steadfast',
            'label' => 'Steadfast / Packzy',
            'readiness' => $state,
            'credentials_ready' => $configured,
            'enabled' => (bool) config('shopmind.shipping_providers.steadfast.enabled', false),
            'sandbox_mode' => (bool) config('shopmind.shipping_providers.steadfast.sandbox', true),
            'authorized_for_live_calls' => $authorized,
            'live_verified' => false,
            'webhook_configured' => filled(config('shopmind.shipping_providers.steadfast.webhook_token')),
            'blockers' => $blockers,
            'credential_env_keys' => [
                'STEADFAST_ENABLED',
                'STEADFAST_API_KEY',
                'STEADFAST_SECRET_KEY',
                'STEADFAST_BASE_URL',
                'STEADFAST_WEBHOOK_TOKEN',
                'STEADFAST_WEBHOOK_REQUIRE_SIGNATURE',
                'STEADFAST_LIVE_CALLS_AUTHORIZED',
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function onboardingChecklist(): array
    {
        return [
            'steps' => [
                'Obtain Pathao and/or Steadfast merchant sandbox credentials and pickup/store IDs.',
                'Set server env keys listed per provider (never in NEXT_PUBLIC / Vite).',
                'Expose public HTTPS APP_URL for /api/v1/webhooks/shipping/{pathao|steadfast}.',
                'Register webhook URL + shared secret/token in the courier merchant panel.',
                'Set PATHAO_LIVE_CALLS_AUTHORIZED / STEADFAST_LIVE_CALLS_AUTHORIZED (or SHIPPING_LIVE_CALLS_AUTHORIZED) only for authorized sandbox drills.',
                'Run a human-witnessed sandbox booking + webhook/poll cycle before claiming LIVE_VERIFIED.',
            ],
            'https_required' => true,
            'real_shipments_disabled_until_authorized' => true,
        ];
    }

    private function pathaoConfigured(): bool
    {
        return (bool) config('shopmind.shipping_providers.pathao.enabled')
            && filled(config('shopmind.shipping_providers.pathao.client_id'))
            && filled(config('shopmind.shipping_providers.pathao.client_secret'))
            && filled(config('shopmind.shipping_providers.pathao.username'))
            && filled(config('shopmind.shipping_providers.pathao.password'));
    }

    private function steadfastConfigured(): bool
    {
        return (bool) config('shopmind.shipping_providers.steadfast.enabled')
            && filled(config('shopmind.shipping_providers.steadfast.api_key'))
            && filled(config('shopmind.shipping_providers.steadfast.secret_key'));
    }

    private function pathaoAuthorized(): bool
    {
        return (bool) config('shopmind.shipping_providers.live_calls_authorized', false)
            || (bool) config('shopmind.shipping_providers.pathao.live_calls_authorized', false);
    }

    private function steadfastAuthorized(): bool
    {
        return (bool) config('shopmind.shipping_providers.live_calls_authorized', false)
            || (bool) config('shopmind.shipping_providers.steadfast.live_calls_authorized', false);
    }

    public function assertHttpAuthorized(string $provider): void
    {
        $ok = match ($provider) {
            'pathao' => $this->pathaoAuthorized(),
            'steadfast' => $this->steadfastAuthorized(),
            default => false,
        };

        if (! $ok) {
            throw new \App\Exceptions\DomainException(
                'Live courier HTTP calls are not authorized for ['.$provider.']. Use SHIPPING_PROVIDER=sandbox or set LIVE_CALLS_AUTHORIZED for an authorized drill.',
                503,
                'shipping_live_calls_not_authorized',
            );
        }
    }
}
