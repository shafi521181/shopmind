<?php

namespace Tests\Feature\Api\V1\Infra;

use App\Enums\StaffRole;
use App\Models\User;
use App\Services\Infra\StagingDeployReadinessService;
use Database\Seeders\RbacSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * INFRA-DEPLOY-VERIFY — non-destructive staging readiness checks.
 * Never claims STAGING_VERIFIED or PRODUCTION_VERIFIED.
 */
class InfraDeployVerifyTest extends TestCase
{
    use RefreshDatabase;

    public function test_staging_report_never_claims_verification_or_leaks_secrets(): void
    {
        config([
            'app.url' => 'http://127.0.0.1:8001',
            'database.connections.mysql.password' => 'SUPER-SECRET-STAGING-DB',
            'database.redis.default.password' => 'SUPER-SECRET-STAGING-REDIS',
            'mail.mailers.smtp.password' => 'SUPER-SECRET-STAGING-SMTP',
        ]);

        $report = app(StagingDeployReadinessService::class)->report();

        $this->assertFalse($report['staging_verified_claim']);
        $this->assertFalse($report['production_verified_claim']);
        $this->assertSame('UNVERIFIED', $report['accuracy_status']);

        $encoded = (string) json_encode($report);
        $this->assertStringNotContainsString('SUPER-SECRET-STAGING-DB', $encoded);
        $this->assertStringNotContainsString('SUPER-SECRET-STAGING-REDIS', $encoded);
        $this->assertStringNotContainsString('SUPER-SECRET-STAGING-SMTP', $encoded);

        $by = collect($report['matrix'])->keyBy('code');
        foreach ($by as $code => $row) {
            $this->assertFalse($row['staging_verified'], $code);
            $this->assertFalse($row['production_verified'], $code);
            $this->assertNotSame(StagingDeployReadinessService::STAGING_VERIFIED, $row['status'], $code);
            $this->assertNotSame(StagingDeployReadinessService::PRODUCTION_VERIFIED, $row['status'], $code);
        }

        $this->assertSame(StagingDeployReadinessService::BLOCKED, $by['staging_host']['status']);
        $this->assertSame(StagingDeployReadinessService::CONFIG_REQUIRED, $by['domains_https']['status']);
        $this->assertSame(StagingDeployReadinessService::CONFIG_REQUIRED, $by['mysql_isolation']['status']);
        $this->assertTrue($by['secrets_flags']['evidence']['live_flags_default_off']['payment_global']);
        $this->assertStringContainsString('8000', $report['app_url_audit']['known_local_inconsistency']);
        $this->assertStringContainsString('8001', $report['app_url_audit']['known_local_inconsistency']);
        $this->assertNotEmpty($report['manual_ops_steps']);
        $this->assertTrue($report['example_artifacts']['staging_compose']);
        $this->assertTrue($report['example_artifacts']['staging_checklist']);
    }

    public function test_live_provider_authorization_flags_remain_disabled_by_default(): void
    {
        $this->assertFalse((bool) config('shopmind.payments.live_calls_authorized'));
        $this->assertFalse((bool) config('shopmind.payments.sslcommerz.live_calls_authorized'));
        $this->assertFalse((bool) config('shopmind.payments.bkash.live_calls_authorized'));
        $this->assertFalse((bool) config('shopmind.shipping_providers.live_calls_authorized'));
        $this->assertFalse((bool) config('shopmind.shipping_providers.pathao.live_calls_authorized'));
        $this->assertFalse((bool) config('shopmind.shipping_providers.steadfast.live_calls_authorized'));
        $this->assertFalse((bool) config('shopmind.ai.live_calls_authorized'));
        $this->assertFalse((bool) config('shopmind.tracking.live_calls_authorized'));
        $this->assertFalse((bool) config('shopmind.mail.live_sends_authorized'));
        $this->assertFalse((bool) config('shopmind.infra.staging_verified'));
        $this->assertFalse((bool) config('shopmind.infra.production_verified'));
    }

    public function test_cors_and_session_defaults_remain_credential_safe(): void
    {
        $this->assertNotContains('*', (array) config('cors.allowed_origins', []));
        $this->assertTrue((bool) config('cors.supports_credentials', false));
        $this->assertTrue((bool) config('session.http_only', true));
        $this->assertSame('lax', (string) config('session.same_site', 'lax'));
    }

    public function test_staff_can_read_staging_readiness_customer_cannot(): void
    {
        $customer = User::factory()->create();
        $this->actingAs($customer)->getJson('/api/v1/staff/infra/staging-readiness')->assertForbidden();

        $this->seed(RbacSeeder::class);
        $admin = User::factory()->staff(StaffRole::Admin)->create();
        $role = \App\Models\Role::query()->where('slug', 'admin')->first();
        if ($role) {
            $admin->roles()->sync([$role->id]);
        }

        $this->actingAs($admin)
            ->getJson('/api/v1/staff/infra/staging-readiness')
            ->assertOk()
            ->assertJsonPath('data.staging_verified_claim', false)
            ->assertJsonPath('data.production_verified_claim', false);
    }
}
