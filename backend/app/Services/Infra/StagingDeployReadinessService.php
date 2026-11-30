<?php

namespace App\Services\Infra;

use Illuminate\Support\Facades\File;

/**
 * INFRA-DEPLOY-VERIFY — staging deployment posture (no secrets, no deploy).
 *
 * States: CODE_READY | CONFIG_REQUIRED | STAGING_VERIFIED | PRODUCTION_VERIFIED | BLOCKED
 * STAGING_VERIFIED / PRODUCTION_VERIFIED are never auto-set without witnessed ops evidence.
 */
class StagingDeployReadinessService
{
    public const CODE_READY = 'CODE_READY';

    public const CONFIG_REQUIRED = 'CONFIG_REQUIRED';

    public const STAGING_VERIFIED = 'STAGING_VERIFIED';

    public const PRODUCTION_VERIFIED = 'PRODUCTION_VERIFIED';

    public const BLOCKED = 'BLOCKED';

    /**
     * @return array<string, mixed>
     */
    public function report(): array
    {
        $appUrl = (string) config('app.url', '');
        $https = str_starts_with(strtolower($appUrl), 'https://');
        $port = (int) (parse_url($appUrl, PHP_URL_PORT) ?: (str_starts_with(strtolower($appUrl), 'https') ? 443 : 80));
        $pathHint = parse_url($appUrl, PHP_URL_HOST).($port ? ':'.$port : '');

        return [
            'staging_verified_claim' => false,
            'production_verified_claim' => false,
            'accuracy_status' => 'UNVERIFIED',
            'secrets_note' => 'Never includes DB/Redis/SMTP/provider secrets. Values are presence/flags/hostnames only.',
            'app_url_audit' => [
                'local_app_url_https' => $https,
                'local_app_url_host_port' => $pathHint,
                'known_local_inconsistency' => 'Laragon artisan may bind :8000 (Sanctum defaults / nginx example) while ShopMind browser acceptance used :8001 — staging must pin one public API origin.',
                'required_staging' => 'https://api.staging.example.com (no bare localhost ports behind public callbacks)',
            ],
            'architecture' => [
                'api' => 'Laravel (php-fpm or artisan) behind nginx TLS',
                'storefront' => 'Next.js standalone / next start behind nginx',
                'admin' => 'Vite static build (nginx) or preview behind nginx',
                'supporting' => 'Isolated MySQL + Redis (+ optional Meilisearch/MinIO)',
            ],
            'matrix' => [
                $this->row('domains_https', 'Staging domains + TLS certificates', self::CONFIG_REQUIRED, 'Need api/www/admin staging hostnames + Let’s Encrypt (or equivalent). Not witnessed.', [
                    'suggested_hosts' => ['api.staging.example.com', 'www.staging.example.com', 'admin.staging.example.com'],
                ]),
                $this->row('public_urls', 'APP_URL / FRONTEND_URL / ADMIN_URL / SANCTUM_STATEFUL_DOMAINS', self::CONFIG_REQUIRED, 'Must match HTTPS origins exactly; local :8000 vs :8001 inconsistency must be eliminated on staging.', [
                    'cors_credentials' => (bool) config('cors.supports_credentials', false),
                    'cors_wildcard_forbidden' => ! in_array('*', (array) config('cors.allowed_origins', []), true),
                ]),
                $this->row('trusted_proxies', 'Trusted proxies + X-Forwarded-*', self::CONFIG_REQUIRED, 'Nginx example forwards proto/for; Laravel trustProxies must be locked to terminator IPs before HTTPS cookies trust X-Forwarded-Proto.', []),
                $this->row('sessions_csrf', 'Sanctum CSRF + secure cookies + staff/customer isolation', self::CODE_READY, 'Middleware boundaries CODE_READY; staging SESSION_SECURE_COOKIE=true + domain isolation CONFIG_REQUIRED / STAGING_VERIFIED only after cookie evidence.', [
                    'http_only' => (bool) config('session.http_only', true),
                    'same_site' => (string) config('session.same_site', 'lax'),
                    'staff_customer_middleware' => true,
                ]),
                $this->row('mysql_isolation', 'Isolated staging MySQL + disposable fixtures', self::CONFIG_REQUIRED, 'Dedicated DB (e.g. shopmind_staging). Never shared Laragon commerce MySQL. Seed disposable catalog/customers/orders only.', [
                    'compose_example' => 'infrastructure/docker-compose.staging.example.yml',
                    'forbid' => 'migrate:fresh on shared/prod; real customer/order clones without scrub',
                ]),
                $this->row('redis_isolation', 'Staging Redis cache/queue/session', self::CONFIG_REQUIRED, 'Dedicated Redis instance or DB index namespace; QUEUE_CONNECTION=redis; CACHE_STORE=redis; SESSION_DRIVER=redis.', []),
                $this->row('workers_scheduler', 'Queue workers + single scheduler leader', self::CODE_READY, 'systemd examples present; staging must run one schedule:run leader + queue:work redis.', [
                    'examples' => ['infrastructure/systemd/shopmind-queue.service.example', 'infrastructure/systemd/shopmind-scheduler.timer.example'],
                ]),
                $this->row('storage', 'Public vs private storage', self::CONFIG_REQUIRED, 'storage:link for public; private disk/S3 for PII uploads; staging MinIO acceptable.', []),
                $this->row('backup_rollback', 'Backup / restore drill / rollback', self::CODE_READY, 'Scripts/examples present; staging restore drill required before STAGING_VERIFIED.', [
                    'backup_example' => 'infrastructure/scripts/backup-mysql.sh.example',
                    'deploy_example' => 'infrastructure/scripts/deploy-release.sh.example',
                ]),
                $this->row('health_monitoring', 'Health checks / monitoring / log retention', self::CODE_READY, '/up /api/v1/health /api/v1/ready CODE_READY; external alerts CONFIG_REQUIRED.', []),
                $this->row('provider_callbacks', 'Payment / courier / Meta webhook HTTPS URLs', self::CONFIG_REQUIRED, 'Register only after staging HTTPS; keep *_LIVE_CALLS_AUTHORIZED false until sandbox E2E.', [
                    'payment' => [
                        '/api/v1/webhooks/payments/sslcommerz',
                        '/api/v1/payments/callbacks/sslcommerz/{success|fail|cancel}',
                        '/api/v1/payments/callbacks/bkash',
                    ],
                    'shipping' => [
                        '/api/v1/webhooks/shipping/pathao',
                        '/api/v1/webhooks/shipping/steadfast',
                    ],
                    'crm_meta' => 'Meta hub verify + X-Hub-Signature-256 webhooks (CRM-LIVE)',
                ]),
                $this->row('smtp_dns', 'SMTP + SPF/DKIM/DMARC for staging sender', self::CONFIG_REQUIRED, 'Staging From domain + DNS; MAIL_LIVE_SENDS_AUTHORIZED default false.', []),
                $this->row('secrets_flags', 'Staging secrets + live provider flags OFF', self::CODE_READY, 'Defaults keep live authorization false; staging vault/env must not enable live flags until authorized drills.', [
                    'live_flags_default_off' => $this->liveFlagsDefaultOff(),
                ]),
                $this->row('staging_host', 'Witnessed staging environment', self::BLOCKED, 'No staging host witnessed in this checkpoint — never STAGING_VERIFIED.', []),
            ],
            'manual_ops_steps' => $this->manualOpsSteps(),
            'example_artifacts' => $this->exampleArtifacts(),
            'blockers' => [
                'No witnessed staging host / TLS certificates',
                'Isolated staging MySQL + Redis not provisioned',
                'APP_URL port inconsistency (:8000 vs :8001) unresolved for public callbacks',
                'Trusted proxies not locked for TLS terminator',
                'SESSION_SECURE_COOKIE / domain isolation not evidenced',
                'Provider sandbox E2E still BLOCKED (PAY-SANDBOX-E2E / SHIP-SANDBOX-E2E)',
                'External monitoring / restore drill not witnessed',
            ],
        ];
    }

    /**
     * @param  array<string, mixed>  $evidence
     * @return array<string, mixed>
     */
    private function row(string $code, string $label, string $status, string $note, array $evidence): array
    {
        return [
            'code' => $code,
            'label' => $label,
            'status' => $status,
            'note' => $note,
            'evidence' => $evidence,
            'staging_verified' => false,
            'production_verified' => false,
        ];
    }

    /**
     * @return array<string, bool>
     */
    private function liveFlagsDefaultOff(): array
    {
        return [
            'payment_global' => ! (bool) config('shopmind.payments.live_calls_authorized', false),
            'payment_sslcommerz' => ! (bool) config('shopmind.payments.sslcommerz.live_calls_authorized', false),
            'payment_bkash' => ! (bool) config('shopmind.payments.bkash.live_calls_authorized', false),
            'shipping_global' => ! (bool) config('shopmind.shipping_providers.live_calls_authorized', false),
            'shipping_pathao' => ! (bool) config('shopmind.shipping_providers.pathao.live_calls_authorized', false),
            'shipping_steadfast' => ! (bool) config('shopmind.shipping_providers.steadfast.live_calls_authorized', false),
            'ai' => ! (bool) config('shopmind.ai.live_calls_authorized', false),
            'tracking' => ! (bool) config('shopmind.tracking.live_calls_authorized', false),
            'mail' => ! (bool) config('shopmind.mail.live_sends_authorized', false),
        ];
    }

    /**
     * @return list<string>
     */
    private function manualOpsSteps(): array
    {
        return [
            '1. Provision DNS: api/www/admin staging subdomains; issue TLS certs.',
            '2. Stand up isolated MySQL (shopmind_staging) + Redis from docker-compose.staging.example.yml — never shared commerce DB.',
            '3. Copy backend/storefront/admin .env.production.example → staging env; set HTTPS APP_URL/FRONTEND_URL/ADMIN_URL; SESSION_SECURE_COOKIE=true.',
            '4. Align SANCTUM_STATEFUL_DOMAINS + CORS to staging origins only (no *).',
            '5. Configure trustProxies to nginx terminator; verify X-Forwarded-Proto=https.',
            '6. php artisan migrate --force on staging DB only; seed disposable fixtures (no real PII).',
            '7. Start php-fpm/next/admin, queue:work redis, single schedule:run leader.',
            '8. storage:link; point private uploads at MinIO/S3 staging bucket.',
            '9. Register provider callback URLs on HTTPS APP_URL; keep all *_LIVE_*_AUTHORIZED=false.',
            '10. Smoke /api/v1/health + /ready; storefront+admin login cookie isolation check.',
            '11. Nightly backup + restore drill into a second disposable DB; document evidence.',
            '12. Only then may ops mark STAGING_VERIFIED in a future report — this checkpoint does not.',
        ];
    }

    /**
     * @return array<string, bool>
     */
    private function exampleArtifacts(): array
    {
        $root = base_path('..');
        $paths = [
            'staging_compose' => 'infrastructure/docker-compose.staging.example.yml',
            'staging_checklist' => 'docs/ops/staging-deployment-checklist.md',
            'nginx' => 'infrastructure/nginx/shopmind.conf.example',
            'deploy' => 'infrastructure/scripts/deploy-release.sh.example',
            'backup' => 'infrastructure/scripts/backup-mysql.sh.example',
            'queue_unit' => 'infrastructure/systemd/shopmind-queue.service.example',
        ];
        $out = [];
        foreach ($paths as $key => $rel) {
            $out[$key] = File::exists($root.DIRECTORY_SEPARATOR.str_replace(['/', '\\'], DIRECTORY_SEPARATOR, $rel));
        }

        return $out;
    }
}
