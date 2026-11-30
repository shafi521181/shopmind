<?php

namespace Tests\Feature\Api\V1\Testing;

use App\Services\Testing\CommerceIsolationService;
use Tests\TestCase;

/**
 * STAGING-DB-1 — isolation probe + fail-closed diagnostics.
 * Config-only (no RefreshDatabase) so mysql overrides cannot break sqlite PHPUnit.
 */
class CommerceIsolationTest extends TestCase
{
    public function test_probe_disabled_by_default_returns_404(): void
    {
        config(['shopmind.commerce_isolation.probe_enabled' => false]);

        $this->getJson('/api/v1/testing/isolation-probe')
            ->assertNotFound()
            ->assertJsonPath('error.code', 'isolation_probe_disabled');
    }

    public function test_shared_database_name_never_isolated(): void
    {
        $this->applySafeLiveFlags();
        config([
            'shopmind.commerce_isolation.probe_enabled' => true,
            'shopmind.commerce_isolation.mutating_tests_authorized' => true,
            'app.env' => 'local',
            'database.default' => 'mysql',
            'database.connections.mysql.database' => 'shopmind ai',
        ]);

        $report = app(CommerceIsolationService::class)->diagnose();
        $this->assertFalse($report['isolated']);
        $this->assertTrue($report['database_forbidden']);
        $this->assertContains('forbidden_database_name', $report['reasons']);

        $this->getJson('/api/v1/testing/isolation-probe')
            ->assertOk()
            ->assertJsonPath('data.isolated', false)
            ->assertJsonPath('data.database_name', 'shopmind ai')
            ->assertJsonPath('data.mutating_allowed', false);

        $encoded = strtolower((string) json_encode($report));
        $this->assertStringNotContainsString('mysql_password', $encoded);
        $this->assertStringNotContainsString('redis_password', $encoded);
    }

    public function test_allowed_staging_database_can_isolate_when_gates_set(): void
    {
        $this->applySafeLiveFlags();
        config([
            'shopmind.commerce_isolation.probe_enabled' => true,
            'shopmind.commerce_isolation.mutating_tests_authorized' => true,
            'app.env' => 'local',
            'database.default' => 'mysql',
            'database.connections.mysql.database' => 'shopmind_staging',
        ]);

        $report = app(CommerceIsolationService::class)->diagnose();
        $this->assertTrue($report['isolated']);
        $this->assertTrue($report['database_allowed']);
        $this->assertFalse($report['database_forbidden']);

        $this->getJson('/api/v1/testing/isolation-probe')
            ->assertOk()
            ->assertJsonPath('data.isolated', true)
            ->assertJsonPath('data.mutating_allowed', true);
    }

    public function test_live_flags_or_production_env_block_isolation(): void
    {
        config([
            'shopmind.commerce_isolation.probe_enabled' => true,
            'shopmind.commerce_isolation.mutating_tests_authorized' => true,
            'app.env' => 'production',
            'database.default' => 'mysql',
            'database.connections.mysql.database' => 'shopmind_staging',
            'shopmind.payments.live_calls_authorized' => true,
            'shopmind.payments.sslcommerz.live_calls_authorized' => false,
            'shopmind.payments.bkash.live_calls_authorized' => false,
            'shopmind.shipping_providers.live_calls_authorized' => false,
            'shopmind.shipping_providers.pathao.live_calls_authorized' => false,
            'shopmind.shipping_providers.steadfast.live_calls_authorized' => false,
            'shopmind.ai.live_calls_authorized' => false,
            'shopmind.tracking.live_calls_authorized' => false,
            'shopmind.mail.live_sends_authorized' => false,
        ]);

        $report = app(CommerceIsolationService::class)->diagnose();
        $this->assertFalse($report['isolated']);
        $this->assertContains('production_env', $report['reasons']);
        $this->assertContains('live_provider_flags_enabled', $report['reasons']);
    }

    public function test_disposable_seeder_refuses_without_isolation(): void
    {
        config([
            'shopmind.commerce_isolation.probe_enabled' => false,
            'shopmind.commerce_isolation.mutating_tests_authorized' => false,
            'database.default' => 'mysql',
            'database.connections.mysql.database' => 'shopmind ai',
        ]);

        $this->expectException(\RuntimeException::class);
        $this->expectExceptionMessage('Commerce isolation not proven');

        $this->seed(\Database\Seeders\BrowserCommerceDisposableSeeder::class);
    }

    private function applySafeLiveFlags(): void
    {
        config([
            'shopmind.payments.live_calls_authorized' => false,
            'shopmind.payments.sslcommerz.live_calls_authorized' => false,
            'shopmind.payments.bkash.live_calls_authorized' => false,
            'shopmind.shipping_providers.live_calls_authorized' => false,
            'shopmind.shipping_providers.pathao.live_calls_authorized' => false,
            'shopmind.shipping_providers.steadfast.live_calls_authorized' => false,
            'shopmind.ai.live_calls_authorized' => false,
            'shopmind.tracking.live_calls_authorized' => false,
            'shopmind.mail.live_sends_authorized' => false,
        ]);
    }
}
