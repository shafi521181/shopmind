<?php

namespace App\Services\Infra;

use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;

/**
 * INFRA-FINAL — production infrastructure acceptance posture (no secrets, no deploy).
 *
 * Matrix values: READY | PARTIAL | BLOCKED | NOT_VERIFIED
 * Local config shape ≠ production verification. HTTPS/Redis/backup/session isolation
 * never auto-PASS without witnessed ops evidence.
 */
class InfraReadinessService
{
    public const READY = 'READY';

    public const PARTIAL = 'PARTIAL';

    public const BLOCKED = 'BLOCKED';

    public const NOT_VERIFIED = 'NOT_VERIFIED';

    /**
     * @return array<string, mixed>
     */
    public function report(): array
    {
        $appUrl = (string) config('app.url', '');
        $httpsApp = str_starts_with(strtolower($appUrl), 'https://');
        $debug = (bool) config('app.debug', false);
        $env = (string) config('app.env', 'production');
        $queue = (string) config('queue.default', 'sync');
        $cache = (string) config('cache.default', 'file');
        $session = (string) config('session.driver', 'file');
        $mailer = (string) config('mail.default', 'log');
        $disk = (string) config('filesystems.default', 'local');

        $corsOrigins = config('cors.allowed_origins', []);
        $corsWildcard = in_array('*', (array) $corsOrigins, true);
        $corsCredentials = (bool) config('cors.supports_credentials', false);

        return [
            'production_verified_claim' => false,
            'accuracy_status' => 'UNVERIFIED',
            'secrets_note' => 'This payload never includes APP_KEY, DB passwords, Redis passwords, SMTP passwords, or provider tokens.',
            'local_vs_production' => [
                'local_config_audited' => true,
                'production_host_witnessed' => false,
                'note' => 'Laragon/local HTTP is not production acceptance. Treat all production rows as NOT_VERIFIED until ops evidence.',
            ],
            'runtime' => [
                'php_requirement' => (string) config('shopmind.infra.required_php', '^8.2'),
                'php_running' => PHP_VERSION,
                'mysql_requirement' => (string) config('shopmind.infra.required_mysql', '8.x'),
                'node_recommendation' => (string) config('shopmind.infra.recommended_node', '>=20 LTS'),
                'redis_recommendation' => (string) config('shopmind.infra.recommended_redis', '6+'),
                'process_managers' => config('shopmind.infra.process_managers', []),
            ],
            'matrix' => [
                $this->row('https_tls_domains', 'HTTPS / TLS / public domains', self::NOT_VERIFIED, 'Nginx example present; production certs/DNS not witnessed.', [
                    'local_app_url_https' => $httpsApp,
                ]),
                $this->row('app_urls_cors', 'APP_URL / FRONTEND_URL / ADMIN_URL / CORS allowlist', $corsWildcard || ! $corsCredentials ? self::BLOCKED : self::PARTIAL, 'Code allowlists FRONTEND_URL+ADMIN_URL with credentials; production origins NOT_VERIFIED.', [
                    'supports_credentials' => $corsCredentials,
                    'wildcard_origins' => $corsWildcard,
                    'origin_count' => is_array($corsOrigins) ? count($corsOrigins) : 0,
                ]),
                $this->row('trusted_proxies', 'Trusted proxies behind TLS terminator', self::PARTIAL, 'Nginx example sets X-Forwarded-*; explicit Laravel trustProxies config not locked — configure before production HTTPS.', []),
                $this->row('sanctum_sessions', 'Sanctum SPA auth + CSRF + cookie flags', self::PARTIAL, 'statefulApi + CSRF wired; production SESSION_SECURE_COOKIE / SESSION_DOMAIN / isolation NOT_VERIFIED.', [
                    'session_http_only_default' => (bool) config('session.http_only', true),
                    'session_same_site_default' => (string) config('session.same_site', 'lax'),
                    'session_encrypt_default' => (bool) config('session.encrypt', false),
                    'staff_customer_middleware' => true,
                ]),
                $this->row('redis', 'Redis (queue/cache/session/rate-limit)', self::NOT_VERIFIED, 'Config supports Redis; local often database/file. Production Redis AUTH/topology not witnessed.', [
                    'queue_connection' => $this->driverLabel($queue),
                    'cache_store' => $this->driverLabel($cache),
                    'session_driver' => $this->driverLabel($session),
                ]),
                $this->row('queues_workers', 'Queue workers / retries / failed jobs', self::PARTIAL, 'systemd queue example + failed driver database-uuids; production worker soak NOT_VERIFIED.', [
                    'queue_connection' => $this->driverLabel($queue),
                    'failed_driver' => (string) config('queue.failed.driver', 'database-uuids'),
                    'graceful_restart' => 'php artisan queue:restart (documented)',
                ]),
                $this->row('scheduler', 'Scheduler topology + withoutOverlapping', self::PARTIAL, 'console.php schedules CMS/shipping/payments/abandon with withoutOverlapping; CRM campaigns event-driven; forecast/fraud recurring jobs incomplete; prod cron NOT_VERIFIED.', [
                    'scheduled_commands' => $this->scheduledCommandSummaries(),
                    'gaps' => [
                        'crm_campaigns' => 'Activated via staff API (no cron dispatcher) — intentional PARTIAL',
                        'forecasting' => 'No recurring artisan schedule (on-demand / advisory)',
                        'fraud_cleanup' => 'Relies on model:prune / job TTL — no dedicated fraud cleanup schedule',
                    ],
                ]),
                $this->row('storage', 'Storage permissions / private uploads / public assets', self::PARTIAL, 'local/public disks + S3 template keys; production object storage + ACL NOT_VERIFIED.', [
                    'default_disk' => $this->driverLabel($disk),
                    'storage_link_required' => $disk === 'public' || $disk === 'local',
                ]),
                $this->row('mysql_backup', 'MySQL backup / restore / retention', self::PARTIAL, 'backup-mysql.sh.example + retention find; restore drill NOT_VERIFIED.', [
                    'example' => 'infrastructure/scripts/backup-mysql.sh.example',
                ]),
                $this->row('app_debug_urls', 'APP_DEBUG=false + production public URLs', $debug && $env === 'production' ? self::BLOCKED : self::PARTIAL, 'Config default APP_DEBUG=false; production APP_ENV/URL cutover NOT_VERIFIED.', [
                    'app_debug' => $debug,
                    'app_env' => $env === 'production' ? 'production' : 'non-production',
                    'app_url_https' => $httpsApp,
                ]),
                $this->row('secrets_logging', 'Secret management / logging / PII redaction', self::PARTIAL, 'Env-based secrets; correlation IDs; mail/social redaction patterns; centralized APM NOT_VERIFIED.', []),
                $this->row('health_monitoring', 'Health checks / monitoring / incidents', self::PARTIAL, '/up + /api/v1/health + /api/v1/ready + staff system-health; external alerting NOT_VERIFIED.', [
                    'liveness' => ['/up', '/api/v1/health'],
                    'readiness' => ['/api/v1/ready'],
                ]),
                $this->row('email_dns', 'SPF / DKIM / DMARC', self::NOT_VERIFIED, 'Documented in MAIL-LIVE checklist; DNS not verified in-app.', [
                    'records' => config('shopmind.infra.email_dns', ['SPF', 'DKIM', 'DMARC']),
                ]),
                $this->row('deploy_rollback', 'Deployment / rollback checklist (not executed)', self::PARTIAL, 'Examples under infrastructure/; CONFIRM=YES gate; no deploy from this checkpoint.', [
                    'examples_present' => $this->exampleArtifactsPresent(),
                ]),
            ],
            'session_isolation_findings' => [
                'customer_middleware' => 'customer alias blocks staff from /me customer routes',
                'staff_middleware' => 'staff:* RBAC on admin APIs',
                'cors_credentials' => $corsCredentials,
                'production_cookie_domain_isolation' => self::NOT_VERIFIED,
                'note' => 'Do not claim production admin/customer session isolation PASS without HTTPS cookie domain evidence.',
            ],
            'queue_scheduler_plan' => [
                'workers' => 'systemd shopmind-queue.service → queue:work redis --tries=3 --max-time=3600',
                'scheduler' => 'Single host timer: schedule:run every minute; rely on withoutOverlapping + cache mutex',
                'duplicate_risk' => 'Running schedule:run on multiple nodes without shared cache/mutex risks duplicate jobs — use one scheduler leader or Redis mutex store',
                'failed_jobs' => 'queue:prune-failed daily; investigate via failed_jobs table / staff ops',
                'graceful_restart' => 'queue:restart after deploy',
            ],
            'backup_monitoring_plan' => [
                'backup' => 'Nightly mysqldump --single-transaction | gzip; retain ≥14d; offsite copy',
                'restore_drill' => 'Quarterly restore to isolated staging DB; verify migrate --force dry inventory',
                'monitoring' => 'Probe /api/v1/health + /api/v1/ready; alert on 5xx, queue lag, disk, TLS expiry',
                'incidents' => 'docs/ops/operational-runbook.md — disable live payments, rotate secrets, queue:restart',
            ],
            'email_dns_checklist' => [
                '1. Publish SPF including SMTP relay / ESP includes',
                '2. Publish DKIM for From domain',
                '3. Publish DMARC (start p=none, move to quarantine/reject)',
                '4. Align MAIL_FROM_ADDRESS with authenticated domain',
                '5. Keep MAIL_LIVE_SENDS_AUTHORIZED=false until sandbox receipt witnessed',
            ],
            'deploy_rollback_checklist' => $this->deployRollbackChecklist(),
            'blockers' => [
                'Production HTTPS certificates and DNS not witnessed',
                'Production Redis topology / AUTH not witnessed',
                'Production Sanctum cookie domain + SESSION_SECURE_COOKIE not witnessed',
                'MySQL restore drill not witnessed',
                'Trusted proxies must be explicitly configured for TLS terminator',
                'External monitoring/alerting not witnessed',
                'Live payment/courier/AI/mail/social remain separately gated',
            ],
            'example_artifacts' => $this->exampleArtifactsPresent(),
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
            'production_verified' => false,
        ];
    }

    private function driverLabel(string $driver): string
    {
        $d = strtolower($driver);
        // Never echo hosts; only driver names.
        return preg_replace('/[^a-z0-9_\-]/', '', $d) ?: 'unknown';
    }

    /**
     * @return list<array{command: string, without_overlapping: bool}>
     */
    private function scheduledCommandSummaries(): array
    {
        /** @var Schedule $schedule */
        $schedule = app(Schedule::class);
        $rows = [];
        foreach ($schedule->events() as $event) {
            $cmd = (string) ($event->command ?? $event->description ?? 'closure');
            $cmd = Str::of($cmd)->after('artisan')->trim()->toString() ?: $cmd;
            $rows[] = [
                'command' => Str::limit($cmd, 120, ''),
                'without_overlapping' => $event->withoutOverlapping ?? false,
            ];
        }

        return $rows;
    }

    /**
     * @return array<string, bool>
     */
    private function exampleArtifactsPresent(): array
    {
        $root = base_path('..');
        $paths = config('shopmind.infra.example_paths', []);
        $out = [];
        foreach ($paths as $key => $rel) {
            $out[$key] = File::exists($root.DIRECTORY_SEPARATOR.str_replace(['/', '\\'], DIRECTORY_SEPARATOR, (string) $rel));
        }

        return $out;
    }

    /**
     * @return list<string>
     */
    private function deployRollbackChecklist(): array
    {
        return [
            '1. Staging first: migrate --force, smoke /health + /ready, queue worker + scheduler timer',
            '2. Confirm APP_DEBUG=false, APP_ENV=production, HTTPS APP_URL/FRONTEND_URL/ADMIN_URL',
            '3. Confirm SANCTUM_STATEFUL_DOMAINS + CORS allowlist match real origins only',
            '4. Confirm SESSION_SECURE_COOKIE=true, SESSION_DOMAIN set for shared API cookie policy',
            '5. Confirm Redis for queue/cache/session; workers: queue:work redis; schedule:run every minute on one leader',
            '6. Confirm object storage + storage:link (if public disk) + backup job + offsite retention',
            '7. Keep payment/courier/AI/mail/social live flags OFF until separate live checkpoints',
            '8. Deploy with infrastructure/scripts/deploy-release.sh.example only when CONFIRM=YES',
            '9. Rollback: previous release tag + restore prior .next/admin dist; artisan up; queue:restart',
            '10. Never migrate:fresh on shared/production data',
            '11. This checkpoint does not execute deploy — production remains UNVERIFIED',
        ];
    }
}
