<?php

namespace App\Services\Testing;

/**
 * STAGING-DB-1 — fail-closed commerce isolation checks (no secrets).
 *
 * Mutating browser/commerce tests must prove isolation via this service / probe.
 * Shared Laragon DB names (e.g. "shopmind ai") never qualify.
 */
class CommerceIsolationService
{
    public const ALLOWED_DATABASE_NAMES = [
        'shopmind_staging',
        'shopmind_browser_commerce',
    ];

    public const FORBIDDEN_DATABASE_NAMES = [
        'shopmind ai',
        'shopmind_ai',
        'shopmind',
        'production',
        'prod',
    ];

    /**
     * @return array{
     *   isolated: bool,
     *   probe_enabled: bool,
     *   app_env: string,
     *   database_name: string,
     *   database_allowed: bool,
     *   database_forbidden: bool,
     *   live_flags_disabled: bool,
     *   live_flags: array<string, bool>,
     *   reasons: list<string>,
     *   secrets_note: string
     * }
     */
    public function diagnose(): array
    {
        $probeEnabled = (bool) config('shopmind.commerce_isolation.probe_enabled', false);
        $appEnv = strtolower((string) config('app.env', 'production'));
        $dbName = $this->databaseName();
        $normalized = $this->normalizeName($dbName);

        $forbidden = $this->isForbiddenName($normalized) || $this->isForbiddenName($dbName);
        $allowed = in_array($normalized, self::ALLOWED_DATABASE_NAMES, true)
            || in_array($dbName, self::ALLOWED_DATABASE_NAMES, true);

        $liveFlags = $this->liveFlags();
        $liveOff = ! in_array(true, array_values($liveFlags), true);

        $reasons = [];
        if (! $probeEnabled) {
            $reasons[] = 'probe_disabled';
        }
        if (in_array($appEnv, ['production', 'prod'], true)) {
            $reasons[] = 'production_env';
        }
        if ($forbidden) {
            $reasons[] = 'forbidden_database_name';
        }
        if (! $allowed) {
            $reasons[] = 'database_not_in_allowlist';
        }
        if (! $liveOff) {
            $reasons[] = 'live_provider_flags_enabled';
        }
        if (! (bool) config('shopmind.commerce_isolation.mutating_tests_authorized', false)) {
            $reasons[] = 'mutating_tests_not_authorized';
        }

        $isolated = $probeEnabled
            && $allowed
            && ! $forbidden
            && $liveOff
            && ! in_array($appEnv, ['production', 'prod'], true)
            && (bool) config('shopmind.commerce_isolation.mutating_tests_authorized', false);

        return [
            'isolated' => $isolated,
            'probe_enabled' => $probeEnabled,
            'app_env' => in_array($appEnv, ['production', 'prod'], true) ? 'production' : 'non-production',
            'database_name' => $dbName,
            'database_allowed' => $allowed,
            'database_forbidden' => $forbidden,
            'live_flags_disabled' => $liveOff,
            'live_flags' => $liveFlags,
            'reasons' => $reasons,
            'secrets_note' => 'No credentials or connection hosts are included.',
        ];
    }

    public function assertIsolatedForMutations(): void
    {
        $report = $this->diagnose();
        if (! $report['isolated']) {
            throw new \RuntimeException(
                'Commerce isolation not proven: '.implode(',', $report['reasons'])
            );
        }
    }

    private function databaseName(): string
    {
        $connection = (string) config('database.default', 'mysql');
        $name = (string) config("database.connections.{$connection}.database", '');

        // Never treat sqlite memory as shared MySQL, but also never as browser-commerce isolation.
        if ($name === ':memory:' || $connection === 'sqlite') {
            return $name === '' ? 'sqlite' : $name;
        }

        return $name;
    }

    private function normalizeName(string $name): string
    {
        return strtolower(trim(str_replace([' ', '-'], ['_', '_'], $name)));
    }

    private function isForbiddenName(string $name): bool
    {
        $n = $this->normalizeName($name);
        foreach (self::FORBIDDEN_DATABASE_NAMES as $bad) {
            if ($n === $this->normalizeName($bad)) {
                return true;
            }
        }

        // Space variant "shopmind ai" already covered; also block exact shared label.
        if (stripos($name, 'shopmind ai') !== false) {
            return true;
        }

        return false;
    }

    /**
     * @return array<string, bool>
     */
    private function liveFlags(): array
    {
        return [
            'payment' => (bool) config('shopmind.payments.live_calls_authorized', false)
                || (bool) config('shopmind.payments.sslcommerz.live_calls_authorized', false)
                || (bool) config('shopmind.payments.bkash.live_calls_authorized', false),
            'shipping' => (bool) config('shopmind.shipping_providers.live_calls_authorized', false)
                || (bool) config('shopmind.shipping_providers.pathao.live_calls_authorized', false)
                || (bool) config('shopmind.shipping_providers.steadfast.live_calls_authorized', false),
            'ai' => (bool) config('shopmind.ai.live_calls_authorized', false),
            'tracking' => (bool) config('shopmind.tracking.live_calls_authorized', false),
            'mail' => (bool) config('shopmind.mail.live_sends_authorized', false),
        ];
    }
}
