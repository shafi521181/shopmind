<?php

namespace App\Services\Commerce\AbandonedCart;

use App\Models\Cart;
use App\Models\CartRecoverySend;
use App\Models\Setting;
use App\Services\Audit\AuditLogger;
use App\Models\User;

class AbandonedCartSettingsService
{
    public function __construct(
        private readonly AbandonedCartMailTransport $mail,
        private readonly ?AuditLogger $audit = null,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function overview(): array
    {
        $this->hydrateFromSettings();

        $transport = $this->mail->mode();
        $mailer = (string) config('mail.default', 'log');
        $smtpHost = (string) config('mail.mailers.smtp.host', '');

        return [
            'enabled' => (bool) config('shopmind.abandoned_cart.enabled', true),
            'idle_hours' => (int) config('shopmind.abandoned_cart.idle_hours', 24),
            'max_attempts' => (int) config('shopmind.abandoned_cart.max_attempts', 2),
            'min_hours_between_attempts' => (int) config('shopmind.abandoned_cart.min_hours_between_attempts', 48),
            'token_ttl_hours' => (int) config('shopmind.abandoned_cart.token_ttl_hours', 72),
            'batch_limit' => (int) config('shopmind.abandoned_cart.batch_limit', 50),
            'schedule_enabled' => (bool) config('shopmind.abandoned_cart.schedule_enabled', true),
            'transport' => $transport,
            'transport_is_mock' => $transport === 'mock',
            'live_sends_authorized' => (bool) config('shopmind.abandoned_cart.live_sends_authorized', false),
            'mailer' => $mailer,
            // Presence only — never expose credentials.
            'smtp_host_configured' => $smtpHost !== '' && ! in_array($mailer, ['log', 'array'], true),
            'delivery_status' => $transport === 'mock' ? 'mocked' : 'UNVERIFIED',
            'accuracy_status' => (string) config('shopmind.abandoned_cart.accuracy_status', 'UNVERIFIED'),
            'stats' => [
                'queued' => CartRecoverySend::query()->where('status', 'queued')->count(),
                'sent' => CartRecoverySend::query()->where('status', 'sent')->count(),
                'failed' => CartRecoverySend::query()->where('status', 'failed')->count(),
                'suppressed' => CartRecoverySend::query()->where('status', 'suppressed')->count(),
                'carts_recovered' => Cart::query()->where('recovery_status', 'recovered')->count(),
            ],
            'ops_notes' => [
                'Default transport is mock — no real SMTP sockets.',
                'Set ABANDONED_CART_MAIL_TRANSPORT=smtp and ABANDONED_CART_LIVE_SENDS_AUTHORIZED=true only after sandbox mailbox proof.',
                'Real SMTP delivery remains UNVERIFIED until ops confirms.',
                'Marketing consent is required; converted/empty/expired carts are suppressed.',
            ],
        ];
    }

    private function hydrateFromSettings(): void
    {
        $rows = Setting::query()->where('group', 'abandoned_cart')->get()->pluck('value', 'key');
        if ($rows->has('enabled')) {
            $enabled = $rows->get('enabled');
            config(['shopmind.abandoned_cart.enabled' => is_bool($enabled)
                ? $enabled
                : filter_var($enabled, FILTER_VALIDATE_BOOLEAN)]);
        }
        foreach (['idle_hours', 'max_attempts', 'min_hours_between_attempts'] as $key) {
            if ($rows->has($key) && is_numeric($rows->get($key))) {
                config(["shopmind.abandoned_cart.{$key}" => (int) $rows->get($key)]);
            }
        }
    }

    /**
     * Persist non-secret operational toggles only (idle hours / enabled / attempts).
     *
     * @param  array{enabled?: bool, idle_hours?: int, max_attempts?: int, min_hours_between_attempts?: int}  $data
     * @return array<string, mixed>
     */
    public function update(array $data, ?User $actor = null): array
    {
        $map = [
            'enabled' => 'abandoned_cart.enabled',
            'idle_hours' => 'abandoned_cart.idle_hours',
            'max_attempts' => 'abandoned_cart.max_attempts',
            'min_hours_between_attempts' => 'abandoned_cart.min_hours_between_attempts',
        ];

        foreach ($map as $input => $configKey) {
            if (! array_key_exists($input, $data)) {
                continue;
            }
            $value = $data[$input];
            Setting::query()->updateOrCreate(
                ['group' => 'abandoned_cart', 'key' => $input],
                ['value' => $value],
            );
            config(["shopmind.{$configKey}" => $value]);
        }

        $this->audit?->record('abandoned_cart.settings_updated', null, null, [
            'keys' => array_keys($data),
        ], $actor, null);

        return $this->overview();
    }
}
