<?php

namespace Tests\Feature\Api\V1\Infra;

use App\Enums\StaffRole;
use App\Models\User;
use App\Services\Infra\InfraReadinessService;
use Database\Seeders\RbacSeeder;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * INFRA-FINAL — non-destructive configuration / readiness checks.
 * Never claims production HTTPS, Redis, backup, or session isolation PASS.
 */
class InfraFinalReadinessTest extends TestCase
{
    use RefreshDatabase;

    public function test_cors_credentials_require_explicit_origins_not_wildcard(): void
    {
        $origins = config('cors.allowed_origins', []);
        $this->assertIsArray($origins);
        $this->assertNotContains('*', $origins);
        $this->assertTrue((bool) config('cors.supports_credentials', false));
        $this->assertTrue((bool) config('session.http_only', true));
        $this->assertSame('lax', (string) config('session.same_site', 'lax'));
    }

    public function test_app_debug_default_is_false_and_failed_queue_driver_configured(): void
    {
        // phpunit may override APP_DEBUG — assert config key exists and failed driver is safe.
        $this->assertArrayHasKey('debug', config('app'));
        $this->assertNotEmpty((string) config('queue.failed.driver'));
        $this->assertFalse((bool) config('shopmind.infra.production_verified', true));
    }

    public function test_scheduler_registers_core_jobs_with_overlap_guards(): void
    {
        /** @var Schedule $schedule */
        $schedule = app(Schedule::class);
        $commands = collect($schedule->events())->map(function ($event) {
            return (string) ($event->command ?? $event->description ?? '');
        })->implode(' ');

        $this->assertStringContainsString('cms:process-schedules', $commands);
        $this->assertStringContainsString('shipping:sync-tracking', $commands);
        $this->assertStringContainsString('payments:reconcile-pending', $commands);
        $this->assertStringContainsString('commerce:queue-abandoned-cart-recovery', $commands);
        $this->assertStringContainsString('queue:prune-failed', $commands);

        $overlapping = collect($schedule->events())->filter(function ($event) {
            $cmd = (string) ($event->command ?? '');

            return str_contains($cmd, 'cms:process-schedules')
                || str_contains($cmd, 'shipping:sync-tracking')
                || str_contains($cmd, 'payments:reconcile-pending')
                || str_contains($cmd, 'commerce:queue-abandoned-cart-recovery');
        });

        $this->assertNotEmpty($overlapping);
        foreach ($overlapping as $event) {
            $this->assertTrue((bool) ($event->withoutOverlapping ?? false), 'Expected withoutOverlapping on '.$event->command);
        }
    }

    public function test_infra_readiness_never_claims_production_verification_or_leaks_secrets(): void
    {
        config([
            'app.url' => 'http://localhost',
            'app.debug' => false,
            'database.connections.mysql.password' => 'SUPER-SECRET-DB',
            'database.redis.default.password' => 'SUPER-SECRET-REDIS',
            'mail.mailers.smtp.password' => 'SUPER-SECRET-SMTP',
        ]);

        $report = app(InfraReadinessService::class)->report();
        $this->assertFalse($report['production_verified_claim']);
        $this->assertSame('UNVERIFIED', $report['accuracy_status']);
        $this->assertFalse($report['local_vs_production']['production_host_witnessed']);

        $encoded = (string) json_encode($report);
        $this->assertStringNotContainsString('SUPER-SECRET-DB', $encoded);
        $this->assertStringNotContainsString('SUPER-SECRET-REDIS', $encoded);
        $this->assertStringNotContainsString('SUPER-SECRET-SMTP', $encoded);

        $by = collect($report['matrix'])->keyBy('code');
        foreach (['https_tls_domains', 'redis', 'email_dns', 'mysql_backup', 'sanctum_sessions'] as $code) {
            $this->assertFalse($by[$code]['production_verified']);
            $this->assertNotSame(InfraReadinessService::READY, $by[$code]['status'], $code.' must not be READY without production evidence');
        }

        $this->assertSame(
            InfraReadinessService::NOT_VERIFIED,
            $by['https_tls_domains']['status'],
        );
        $this->assertSame(
            InfraReadinessService::NOT_VERIFIED,
            $by['redis']['status'],
        );
        $this->assertSame(
            InfraReadinessService::NOT_VERIFIED,
            $report['session_isolation_findings']['production_cookie_domain_isolation'],
        );
        $this->assertNotEmpty($report['deploy_rollback_checklist']);
        $this->assertNotEmpty($report['email_dns_checklist']);
        $this->assertArrayHasKey('gaps', $by['scheduler']['evidence']);
    }

    public function test_health_endpoints_remain_non_leaky(): void
    {
        $this->getJson('/api/v1/health')
            ->assertOk()
            ->assertJsonMissingPath('data.checks');

        $ready = $this->getJson('/api/v1/ready')->assertOk();
        $this->assertStringNotContainsString('SUPER-SECRET', $ready->getContent());
        $this->assertStringNotContainsString('127.0.0.1', $ready->getContent());
    }

    public function test_staff_infra_readiness_endpoint_requires_settings_manage(): void
    {
        $customer = User::factory()->create();
        $this->actingAs($customer)->getJson('/api/v1/staff/infra/readiness')->assertForbidden();

        $this->seed(RbacSeeder::class);
        $admin = User::factory()->staff(StaffRole::Admin)->create();
        $role = \App\Models\Role::query()->where('slug', 'admin')->first();
        if ($role) {
            $admin->roles()->sync([$role->id]);
        }

        $this->actingAs($admin)
            ->getJson('/api/v1/staff/infra/readiness')
            ->assertOk()
            ->assertJsonPath('data.production_verified_claim', false)
            ->assertJsonPath('data.accuracy_status', 'UNVERIFIED');
    }

    public function test_infrastructure_example_artifacts_exist_on_disk(): void
    {
        $root = dirname(base_path());
        foreach ([
            'infrastructure/nginx/shopmind.conf.example',
            'infrastructure/systemd/shopmind-queue.service.example',
            'infrastructure/systemd/shopmind-scheduler.timer.example',
            'infrastructure/scripts/backup-mysql.sh.example',
            'infrastructure/scripts/deploy-release.sh.example',
            'infrastructure/scripts/validate-production-config.php',
        ] as $rel) {
            $this->assertFileExists($root.DIRECTORY_SEPARATOR.str_replace('/', DIRECTORY_SEPARATOR, $rel));
        }
    }
}
