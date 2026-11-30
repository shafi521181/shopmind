<?php

namespace Tests\Feature\Api\V1;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class HealthTest extends TestCase
{
    use RefreshDatabase;

    public function test_health_does_not_leak_infrastructure_drivers(): void
    {
        $response = $this->getJson('/api/v1/health');

        $response->assertOk()
            ->assertJsonPath('data.status', 'ok')
            ->assertJsonPath('data.version', 'v1')
            ->assertJsonMissingPath('data.checks');

        $this->assertFalse(str_contains(strtolower($response->getContent()), 'mysql'));
        $this->assertFalse(str_contains(strtolower($response->getContent()), 'redis'));
    }

    public function test_ready_reports_database_without_host_details(): void
    {
        $response = $this->getJson('/api/v1/ready');

        $response->assertOk()
            ->assertJsonPath('data.status', 'ready')
            ->assertJsonPath('data.checks.database', 'ok');

        $this->assertStringNotContainsString('127.0.0.1', $response->getContent());
        $this->assertStringNotContainsString('sqlite', strtolower($response->getContent()));
    }

    public function test_correlation_id_is_echoed(): void
    {
        $response = $this->withHeader('X-Correlation-ID', 'test-corr-123')
            ->getJson('/api/v1/health');

        $response->assertOk()
            ->assertHeader('X-Correlation-ID', 'test-corr-123');
    }
}
