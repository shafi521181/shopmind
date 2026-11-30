<?php

namespace Tests\Feature\Api\V1\Crm;

use App\Enums\StaffRole;
use App\Models\Address;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CustomerAccountSelfServiceTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_access_account_self_service(): void
    {
        $this->getJson('/api/v1/me/account')->assertUnauthorized();
        $this->getJson('/api/v1/me/addresses')->assertUnauthorized();
    }

    public function test_staff_cannot_use_customer_account_routes(): void
    {
        $staff = User::factory()->staff(StaffRole::Manager)->create();

        $this->actingAs($staff)
            ->getJson('/api/v1/me/account')
            ->assertForbidden();
    }

    public function test_customer_can_read_and_update_own_account_only(): void
    {
        $customer = User::factory()->create([
            'name' => 'Ada Customer',
            'phone' => '01710000001',
        ]);
        $other = User::factory()->create(['name' => 'Other']);

        $this->actingAs($customer)
            ->getJson('/api/v1/me/account')
            ->assertOk()
            ->assertJsonPath('data.id', $customer->id)
            ->assertJsonPath('data.email', $customer->email)
            ->assertJsonMissingPath('data.password');

        $this->actingAs($customer)
            ->patchJson('/api/v1/me/account', [
                'name' => 'Ada Updated',
                'phone' => '01719999999',
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Ada Updated')
            ->assertJsonPath('data.phone', '01719999999');

        $this->assertDatabaseHas('users', [
            'id' => $customer->id,
            'name' => 'Ada Updated',
            'phone' => '01719999999',
        ]);

        $this->assertDatabaseHas('users', [
            'id' => $other->id,
            'name' => 'Other',
        ]);
    }

    public function test_customer_address_crud_is_owner_scoped(): void
    {
        $customer = User::factory()->create();
        $other = User::factory()->create();

        $created = $this->actingAs($customer)
            ->postJson('/api/v1/me/addresses', [
                'label' => 'Home',
                'name' => 'Ada',
                'phone' => '01710000001',
                'line1' => 'House 12, Road 4',
                'division' => 'Dhaka',
                'district' => 'Dhaka',
                'area' => 'Gulshan',
                'is_default_shipping' => true,
            ])
            ->assertCreated()
            ->json('data');

        $this->actingAs($customer)
            ->getJson('/api/v1/me/addresses')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $foreign = Address::query()->create([
            'user_id' => $other->id,
            'label' => 'Other',
            'name' => 'Other',
            'phone' => '01710000002',
            'line1' => 'Somewhere',
            'division' => 'Dhaka',
            'district' => 'Dhaka',
            'country_code' => 'BD',
        ]);

        $this->actingAs($customer)
            ->deleteJson('/api/v1/me/addresses/'.$foreign->id)
            ->assertNotFound();

        $this->actingAs($customer)
            ->deleteJson('/api/v1/me/addresses/'.$created['id'])
            ->assertOk();

        $this->assertSoftDeleted('addresses', ['id' => $created['id']]);
    }
}
