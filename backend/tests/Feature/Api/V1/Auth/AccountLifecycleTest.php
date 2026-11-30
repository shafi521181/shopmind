<?php

namespace Tests\Feature\Api\V1\Auth;

use App\Enums\StaffRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

class AccountLifecycleTest extends TestCase
{
    use RefreshDatabase;

    public function test_suspended_user_cannot_login(): void
    {
        $user = User::factory()->suspended()->create([
            'email' => 'blocked@example.com',
            'password' => 'Password1',
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => $user->email,
            'password' => 'Password1',
        ])->assertForbidden()
            ->assertJsonPath('code', 'account_suspended');
    }

    public function test_customer_cannot_access_staff_ping(): void
    {
        $user = User::factory()->create([
            'email' => 'cust@example.com',
            'password' => 'Password1',
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => $user->email,
            'password' => 'Password1',
            'portal' => 'customer',
        ])->assertOk();

        $this->getJson('/api/v1/staff/ping')
            ->assertForbidden()
            ->assertJsonPath('code', 'staff_required');

        $this->getJson('/api/v1/customer/ping')
            ->assertOk()
            ->assertJsonPath('data.portal', 'customer');
    }

    public function test_staff_can_access_staff_ping_and_not_customer_ping(): void
    {
        $user = User::factory()->staff(StaffRole::Admin)->create([
            'email' => 'admin@example.com',
            'password' => 'Password1',
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => $user->email,
            'password' => 'Password1',
            'portal' => 'staff',
        ])->assertOk();

        $this->getJson('/api/v1/staff/ping')
            ->assertOk()
            ->assertJsonPath('data.portal', 'staff');

        $this->getJson('/api/v1/customer/ping')
            ->assertForbidden()
            ->assertJsonPath('code', 'customer_required');
    }

    public function test_email_verification_signed_link(): void
    {
        $user = User::factory()->unverified()->create([
            'email' => 'verify@example.com',
            'password' => 'Password1',
        ]);

        $url = URL::temporarySignedRoute(
            'api.v1.auth.verification.verify',
            now()->addMinutes(30),
            [
                'id' => $user->id,
                'hash' => sha1($user->email),
            ]
        );

        $this->getJson($url)->assertOk()
            ->assertJsonPath('message', 'Email verified.');

        $this->assertTrue($user->fresh()->hasVerifiedEmail());
    }

    public function test_revoke_others_bumps_session_version(): void
    {
        $user = User::factory()->create([
            'email' => 'sessions@example.com',
            'password' => 'Password1',
        ]);

        $original = $user->session_version;

        $this->postJson('/api/v1/auth/login', [
            'email' => $user->email,
            'password' => 'Password1',
        ])->assertOk();

        $this->postJson('/api/v1/auth/sessions/revoke-others')->assertOk();

        $this->assertNotSame($original, $user->fresh()->session_version);
        $this->getJson('/api/v1/auth/user')->assertOk();
    }
}
