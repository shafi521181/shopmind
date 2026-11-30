<?php

namespace Tests\Feature\Api\V1\Auth;

use App\Models\User;
use App\Services\Otp\OtpProvider;
use App\Services\Otp\OtpService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Tests\Support\CapturingOtpProvider;
use Tests\TestCase;

class OtpTest extends TestCase
{
    use RefreshDatabase;

    public function test_otp_request_fails_when_not_configured(): void
    {
        Config::set('shopmind.otp.enabled', false);

        $this->postJson('/api/v1/auth/otp/request', [
            'phone' => '+8801711111111',
        ])->assertStatus(503)
            ->assertJsonPath('code', 'otp_not_configured');
    }

    public function test_otp_flow_when_provider_configured(): void
    {
        Config::set('shopmind.otp.enabled', true);

        $provider = new CapturingOtpProvider;
        $this->app->instance(OtpProvider::class, $provider);
        $this->app->forgetInstance(OtpService::class);
        $this->app->singleton(OtpService::class, fn ($app) => new OtpService($app->make(OtpProvider::class)));

        $user = User::factory()->create([
            'phone' => '+8801711111111',
            'password' => 'Password1',
        ]);

        $this->postJson('/api/v1/auth/otp/request', [
            'phone' => $user->phone,
            'purpose' => 'login',
        ])->assertOk();

        $this->assertNotNull($provider->lastCode);

        $this->postJson('/api/v1/auth/otp/verify', [
            'phone' => $user->phone,
            'code' => $provider->lastCode,
            'purpose' => 'login',
        ])->assertOk()
            ->assertJsonPath('data.phone', $user->phone);

        $this->getJson('/api/v1/auth/user')->assertOk();
    }
}
