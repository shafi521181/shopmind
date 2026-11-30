<?php

namespace Tests\Feature\Api\V1\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class RegistrationLoginTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_can_register_and_fetch_session_user(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Ayesha Rahman',
            'email' => 'ayesha@example.com',
            'password' => 'Password1',
            'password_confirmation' => 'Password1',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.email', 'ayesha@example.com')
            ->assertJsonPath('data.type', 'customer')
            ->assertJsonMissingPath('data.password');

        $this->assertDatabaseHas('users', [
            'email' => 'ayesha@example.com',
            'type' => 'customer',
        ]);

        $user = User::query()->where('email', 'ayesha@example.com')->first();
        $this->assertNotSame('Password1', $user->password);
        $this->assertTrue(Hash::check('Password1', $user->password));

        $this->getJson('/api/v1/auth/user')
            ->assertOk()
            ->assertJsonPath('data.email', 'ayesha@example.com');
    }

    public function test_login_rejects_invalid_credentials_without_leaking_existence_details(): void
    {
        User::factory()->create([
            'email' => 'known@example.com',
            'password' => 'Password1',
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'known@example.com',
            'password' => 'WrongPass1',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['email']);
    }

    public function test_logout_clears_session(): void
    {
        $user = User::factory()->create([
            'email' => 'logout@example.com',
            'password' => 'Password1',
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => $user->email,
            'password' => 'Password1',
        ])->assertOk();

        $this->assertAuthenticatedAs($user);

        $this->postJson('/api/v1/auth/logout')
            ->assertOk()
            ->assertJsonPath('message', 'Logged out.');

        $this->assertGuest();
        $this->getJson('/api/v1/auth/user')->assertUnauthorized();
    }

    public function test_register_validation_envelope(): void
    {
        $this->postJson('/api/v1/auth/register', [
            'name' => '',
            'email' => 'not-an-email',
            'password' => 'short',
        ])->assertStatus(422)
            ->assertJsonStructure(['message', 'errors']);
    }
}
