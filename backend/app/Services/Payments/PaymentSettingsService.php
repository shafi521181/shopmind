<?php

namespace App\Services\Payments;

use App\Exceptions\DomainException;
use App\Models\Setting;
use App\Models\User;
use App\Services\Governance\GovernanceService;

/**
 * Admin-facing payment method toggles + readiness (no secrets).
 * Credentials remain env/config only; enabling a live provider requires credentials.
 */
class PaymentSettingsService
{
    public const SETTING_GROUP = 'payments';

    public const SETTING_KEY = 'method_enabled';

    /** @var list<string> */
    public const METHOD_CODES = ['cod', 'sslcommerz', 'bkash'];

    public function __construct(
        private readonly ?GovernanceService $governance = null,
    ) {}

    /**
     * @return array{
     *   default_provider: string,
     *   sandbox_default: bool,
     *   sandbox_mode_label: string,
     *   secrets_note: string,
     *   methods: list<array<string, mixed>>
     * }
     */
    public function overview(): array
    {
        $default = (string) config('shopmind.payments.default_provider', 'sandbox');
        $readiness = app(PaymentProviderReadinessService::class)->report();

        return [
            'default_provider' => $default,
            'sandbox_default' => $default === 'sandbox',
            'sandbox_mode_label' => (string) config('shopmind.payments.sandbox.mode_label', 'SANDBOX'),
            'secrets_note' => 'Gateway credentials stay in server environment configuration only. This screen never accepts or returns secrets.',
            'methods' => array_map(fn (string $code) => $this->methodStatus($code), self::METHOD_CODES),
            'provider_readiness' => $readiness,
            'live_verified_claim' => false,
        ];
    }

    public function isMethodEnabled(string $code): bool
    {
        $code = strtolower($code);
        if (! in_array($code, self::METHOD_CODES, true)) {
            return false;
        }

        $stored = $this->storedToggles();
        if (array_key_exists($code, $stored)) {
            return (bool) $stored[$code];
        }

        return $this->configDefaultEnabled($code);
    }

    public function credentialsReady(string $code): bool
    {
        return match (strtolower($code)) {
            'cod' => true,
            'sslcommerz' => filled(config('shopmind.payments.sslcommerz.store_id'))
                && filled(config('shopmind.payments.sslcommerz.store_password')),
            'bkash' => filled(config('shopmind.payments.bkash.app_key'))
                && filled(config('shopmind.payments.bkash.app_secret'))
                && filled(config('shopmind.payments.bkash.username'))
                && filled(config('shopmind.payments.bkash.password')),
            default => false,
        };
    }

    /**
     * @param  array<string, bool>  $toggles
     * @return array{methods: list<array<string, mixed>>}
     */
    public function updateToggles(array $toggles, ?User $actor = null): array
    {
        $next = $this->effectiveToggles();

        foreach ($toggles as $code => $enabled) {
            $code = strtolower((string) $code);
            if (! in_array($code, self::METHOD_CODES, true)) {
                throw new DomainException("Unknown payment method [{$code}].", 422, 'invalid_payment_method');
            }

            $enabled = (bool) $enabled;
            if ($enabled && in_array($code, ['sslcommerz', 'bkash'], true) && ! $this->credentialsReady($code)) {
                throw new DomainException(
                    "Cannot enable [{$code}] — required server credentials are missing. Configure env secrets first.",
                    422,
                    'payment_credentials_missing',
                );
            }

            $next[$code] = $enabled;
        }

        $setting = Setting::query()->firstOrNew([
            'group' => self::SETTING_GROUP,
            'key' => self::SETTING_KEY,
        ]);
        $before = $setting->exists ? ['value' => $setting->value] : null;
        $setting->value = $next;
        $setting->save();

        if ($this->governance && $actor) {
            $this->governance->revise(
                'payments',
                self::SETTING_GROUP.'.'.self::SETTING_KEY,
                $before,
                ['value' => $next],
                $actor,
                'Admin payment method toggles updated',
            );
            $this->governance->audit(
                'payments.settings.update',
                $setting,
                $before,
                ['value' => $next],
                $actor,
            );
        }

        return ['methods' => array_map(fn (string $code) => $this->methodStatus($code), self::METHOD_CODES)];
    }

    /**
     * @return array<string, mixed>
     */
    private function methodStatus(string $code): array
    {
        $enabled = $this->isMethodEnabled($code);
        $ready = $this->credentialsReady($code);
        $sandbox = match ($code) {
            'cod' => false,
            'sslcommerz' => (bool) config('shopmind.payments.sslcommerz.sandbox', true),
            'bkash' => (bool) config('shopmind.payments.bkash.sandbox', true),
            default => true,
        };

        $blockers = [];
        if (in_array($code, ['sslcommerz', 'bkash'], true) && ! $ready) {
            $blockers[] = 'credentials_missing';
        }
        if ($enabled && in_array($code, ['sslcommerz', 'bkash'], true) && $sandbox) {
            $blockers[] = 'sandbox_mode';
        }

        $readinessState = match ($code) {
            'cod' => PaymentProviderReadinessService::STATE_CONFIGURED,
            'sslcommerz', 'bkash' => $ready
                ? PaymentProviderReadinessService::STATE_CONFIGURED
                : PaymentProviderReadinessService::STATE_MOCKED,
            default => PaymentProviderReadinessService::STATE_MOCKED,
        };

        return [
            'code' => $code,
            'label' => match ($code) {
                'cod' => 'Cash on Delivery',
                'sslcommerz' => 'Card / SSLCommerz',
                'bkash' => 'bKash',
                default => $code,
            },
            'type' => $code === 'cod' ? 'offline' : 'online',
            'enabled' => $enabled,
            'credentials_ready' => $ready,
            'can_enable' => $code === 'cod' || $ready,
            'sandbox_mode' => $sandbox,
            'readiness' => $readinessState,
            'live_verified' => false,
            'test_mode_label' => $sandbox && $code !== 'cod'
                ? (string) config('shopmind.payments.sandbox.mode_label', 'SANDBOX — not a real payment')
                : null,
            'blockers' => $blockers,
        ];
    }

    /**
     * @return array<string, bool>
     */
    private function storedToggles(): array
    {
        $raw = Setting::query()
            ->where('group', self::SETTING_GROUP)
            ->where('key', self::SETTING_KEY)
            ->value('value');

        if (! is_array($raw)) {
            return [];
        }

        $out = [];
        foreach (self::METHOD_CODES as $code) {
            if (array_key_exists($code, $raw)) {
                $out[$code] = (bool) $raw[$code];
            }
        }

        return $out;
    }

    /**
     * @return array<string, bool>
     */
    private function effectiveToggles(): array
    {
        $out = [];
        foreach (self::METHOD_CODES as $code) {
            $out[$code] = $this->isMethodEnabled($code);
        }

        return $out;
    }

    private function configDefaultEnabled(string $code): bool
    {
        return match ($code) {
            'cod' => (bool) config('shopmind.commerce.cod.enabled', true),
            'sslcommerz' => (bool) config('shopmind.payments.sslcommerz.enabled', false),
            'bkash' => (bool) config('shopmind.payments.bkash.enabled', false),
            default => false,
        };
    }
}
