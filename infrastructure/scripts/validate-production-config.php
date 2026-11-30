#!/usr/bin/env php
<?php

/**
 * ShopMind AI — presence-only production configuration validator.
 *
 * Usage:
 *   php infrastructure/scripts/validate-production-config.php [--env-file=path] [--storefront-env=path] [--admin-env=path]
 *
 * Never prints secret values. Exit 0 = all required checks pass for a production-shaped env.
 * Exit 1 = failures / blockers. Exit 2 = usage error.
 *
 * Does not mutate configuration. Does not enable live payments.
 */

declare(strict_types=1);

$opts = getopt('', ['env-file::', 'storefront-env::', 'admin-env::', 'strict::', 'help']);
if (isset($opts['help'])) {
    fwrite(STDOUT, "Usage: php validate-production-config.php [--env-file=backend/.env] [--storefront-env=storefront/.env.local] [--admin-env=admin/.env]\n");
    exit(0);
}

$root = dirname(__DIR__, 2);
$backendEnv = $opts['env-file'] ?? ($root.'/backend/.env');
$storefrontEnv = $opts['storefront-env'] ?? ($root.'/storefront/.env.local');
$adminEnv = $opts['admin-env'] ?? ($root.'/admin/.env');
$strict = array_key_exists('strict', $opts);

$failures = [];
$warnings = [];
$ok = [];

function loadEnv(string $path): array
{
    if (! is_file($path)) {
        return ['_missing' => true];
    }
    $vars = [];
    foreach (file($path, FILE_IGNORE_NEW_LINES) as $line) {
        $line = trim($line);
        if ($line === '' || str_starts_with($line, '#') || ! str_contains($line, '=')) {
            continue;
        }
        [$k, $v] = explode('=', $line, 2);
        $k = trim($k);
        $v = trim($v);
        if ((str_starts_with($v, '"') && str_ends_with($v, '"')) || (str_starts_with($v, "'") && str_ends_with($v, "'"))) {
            $v = substr($v, 1, -1);
        }
        $vars[$k] = $v;
    }

    return $vars;
}

function present(array $env, string $key): bool
{
    return isset($env[$key]) && trim((string) $env[$key]) !== '' && ! in_array(strtolower((string) $env[$key]), ['null', 'change_me', 'change-me', 'todo', 'xxx'], true);
}

function isHttpsUrl(?string $url): bool
{
    return is_string($url) && preg_match('#^https://#i', $url) === 1;
}

function report(string $status, string $code, string $message): void
{
    fwrite(STDOUT, sprintf("[%s] %s — %s\n", $status, $code, $message));
}

$be = loadEnv($backendEnv);
$sf = loadEnv($storefrontEnv);
$ad = loadEnv($adminEnv);

if (($be['_missing'] ?? false) === true) {
    $failures[] = 'backend_env_missing';
    report('FAIL', 'backend_env', 'Backend env file not found: '.$backendEnv);
} else {
    $ok[] = 'backend_env_found';
    report('OK', 'backend_env', 'Backend env file found (values not printed)');
}

$requiredBackend = [
    'APP_KEY', 'APP_URL', 'APP_ENV', 'DB_CONNECTION', 'DB_HOST', 'DB_DATABASE', 'DB_USERNAME',
    'FRONTEND_URL', 'ADMIN_URL', 'SANCTUM_STATEFUL_DOMAINS',
];

foreach ($requiredBackend as $key) {
    if (! present($be, $key)) {
        $failures[] = 'missing_'.$key;
        report('FAIL', $key, 'Required variable missing or empty');
    } else {
        $ok[] = $key;
        report('OK', $key, 'Present (non-empty)');
    }
}

if (present($be, 'APP_ENV') && ($be['APP_ENV'] ?? '') === 'production') {
    if (($be['APP_DEBUG'] ?? 'true') !== 'false') {
        $failures[] = 'app_debug_on';
        report('FAIL', 'APP_DEBUG', 'Must be false when APP_ENV=production');
    } else {
        report('OK', 'APP_DEBUG', 'false');
    }
    if (! isHttpsUrl($be['APP_URL'] ?? null)) {
        $failures[] = 'app_url_not_https';
        report('FAIL', 'APP_URL', 'Production APP_URL must be https://…');
    }
    if (! isHttpsUrl($be['FRONTEND_URL'] ?? null) || ! isHttpsUrl($be['ADMIN_URL'] ?? null)) {
        $failures[] = 'spa_urls_not_https';
        report('FAIL', 'SPA_URLS', 'FRONTEND_URL and ADMIN_URL must be https in production');
    }
    if (($be['SESSION_SECURE_COOKIE'] ?? 'false') !== 'true') {
        $failures[] = 'session_insecure';
        report('FAIL', 'SESSION_SECURE_COOKIE', 'Must be true in production');
    }
    if (! present($be, 'CMS_REVALIDATE_SECRET')) {
        $failures[] = 'cms_revalidate_secret';
        report('FAIL', 'CMS_REVALIDATE_SECRET', 'Required for CMS publish → storefront revalidation');
    } else {
        report('OK', 'CMS_REVALIDATE_SECRET', 'Present (value redacted)');
    }
} else {
    $warnings[] = 'not_production_env';
    report('WARN', 'APP_ENV', 'Not production — treating as local/staging readiness scan');
}

$payment = $be['PAYMENT_PROVIDER'] ?? 'sandbox';
if ($payment === 'sandbox' || $payment === 'cod') {
    report('OK', 'PAYMENT_PROVIDER', 'sandbox/cod (safe default)');
} elseif (in_array($payment, ['sslcommerz', 'bkash'], true)) {
    $enabledKey = $payment === 'sslcommerz' ? 'SSLCOMMERZ_ENABLED' : 'BKASH_ENABLED';
    $sandboxKey = $payment === 'sslcommerz' ? 'SSLCOMMERZ_SANDBOX' : 'BKASH_SANDBOX';
    if (($be[$enabledKey] ?? 'false') !== 'true') {
        $failures[] = 'payment_not_enabled';
        report('FAIL', 'PAYMENT_PROVIDER', $payment.' selected but '.$enabledKey.' is not true');
    } elseif (($be[$sandboxKey] ?? 'true') !== 'true' && ($be['APP_ENV'] ?? '') === 'production') {
        $warnings[] = 'live_gateway_mode';
        report('WARN', $sandboxKey, 'false in production — requires explicit go-live approval; adapters exist but live mode not auto-enabled');
    } else {
        report('OK', 'PAYMENT_PROVIDER', $payment.' selected (credentials presence checked separately)');
    }
} else {
    $failures[] = 'unknown_payment_provider';
    report('FAIL', 'PAYMENT_PROVIDER', 'Unknown provider "'.$payment.'"');
}

if (($be['SSLCOMMERZ_SANDBOX'] ?? 'true') === 'false' || ($be['BKASH_SANDBOX'] ?? 'true') === 'false') {
    $warnings[] = 'live_gateway_flags';
    report('WARN', 'GATEWAY_SANDBOX_FLAGS', 'SSLCOMMERZ_SANDBOX or BKASH_SANDBOX is false — do not enable without credentials + approval');
}

$ai = $be['AI_PROVIDER'] ?? 'sandbox';
if ($ai === 'openai') {
    if (! present($be, 'OPENAI_API_KEY') || ($be['OPENAI_ENABLED'] ?? 'false') !== 'true') {
        $failures[] = 'openai_incomplete';
        report('FAIL', 'AI_PROVIDER', 'openai selected but OPENAI_ENABLED/OPENAI_API_KEY incomplete');
    } else {
        report('OK', 'AI_PROVIDER', 'openai credentials present (value redacted)');
    }
} else {
    report('OK', 'AI_PROVIDER', 'sandbox (safe default)');
}

if (($sf['_missing'] ?? false) === true) {
    $warnings[] = 'storefront_env_missing';
    report('WARN', 'storefront_env', 'Storefront env not found: '.$storefrontEnv);
} else {
    foreach (['NEXT_PUBLIC_APP_URL', 'NEXT_PUBLIC_API_BASE_URL', 'NEXT_PUBLIC_API_ORIGIN'] as $key) {
        if (! present($sf, $key)) {
            $failures[] = 'sf_'.$key;
            report('FAIL', $key, 'Storefront required public URL missing');
        } else {
            report('OK', $key, 'Present');
        }
    }
    if (isset($sf['NEXT_PUBLIC_OPENAI_API_KEY']) || isset($sf['NEXT_PUBLIC_CMS_REVALIDATE_SECRET'])) {
        $failures[] = 'secret_leaked_public';
        report('FAIL', 'NEXT_PUBLIC_SECRETS', 'Secret-like key found under NEXT_PUBLIC_*');
    }
    if (($be['APP_ENV'] ?? '') === 'production' || $strict) {
        if (($sf['NEXT_PUBLIC_INTEGRATION_MODE'] ?? '') !== 'live') {
            $failures[] = 'integration_not_live';
            report('FAIL', 'NEXT_PUBLIC_INTEGRATION_MODE', 'Must be live for production');
        }
        foreach ([
            'NEXT_PUBLIC_USE_HOMEPAGE_FIXTURES',
            'NEXT_PUBLIC_USE_CATALOG_FIXTURES',
            'NEXT_PUBLIC_USE_CHECKOUT_FIXTURES',
            'NEXT_PUBLIC_USE_AI_FIXTURES',
        ] as $flag) {
            if (($sf[$flag] ?? 'true') !== 'false') {
                $failures[] = 'fixture_'.$flag;
                report('FAIL', $flag, 'Must be false in production');
            }
        }
        if (! present($sf, 'CMS_REVALIDATE_SECRET')) {
            $failures[] = 'sf_cms_secret';
            report('FAIL', 'CMS_REVALIDATE_SECRET', 'Storefront server secret missing');
        } elseif (present($be, 'CMS_REVALIDATE_SECRET') && ($sf['CMS_REVALIDATE_SECRET'] ?? '') !== ($be['CMS_REVALIDATE_SECRET'] ?? '')) {
            $failures[] = 'cms_secret_mismatch';
            report('FAIL', 'CMS_REVALIDATE_SECRET', 'Backend and storefront secrets do not match (values redacted)');
        } else {
            report('OK', 'CMS_REVALIDATE_SECRET', 'Storefront secret present');
        }
    }
}

if (($ad['_missing'] ?? false) !== true) {
    foreach (['VITE_API_BASE_URL', 'VITE_API_ORIGIN', 'VITE_APP_URL'] as $key) {
        if (! present($ad, $key)) {
            $warnings[] = 'admin_'.$key;
            report('WARN', $key, 'Admin URL missing (required at build time)');
        } else {
            report('OK', $key, 'Present');
        }
    }
    if (isset($ad['VITE_OPENAI_API_KEY']) || isset($ad['VITE_CMS_REVALIDATE_SECRET'])) {
        $failures[] = 'admin_secret_leak';
        report('FAIL', 'VITE_SECRETS', 'Secret-like key found under VITE_*');
    }
}

fwrite(STDOUT, "\n=== SUMMARY ===\n");
fwrite(STDOUT, 'OK: '.count($ok)."\n");
fwrite(STDOUT, 'WARN: '.count($warnings)."\n");
fwrite(STDOUT, 'FAIL: '.count($failures)."\n");

if ($failures !== []) {
    fwrite(STDOUT, "RESULT: BLOCKED / FAIL\n");
    exit(1);
}

fwrite(STDOUT, "RESULT: PASS (with ".count($warnings)." warnings)\n");
exit(0);
