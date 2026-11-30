<?php

namespace Tests\Feature\Api\V1\Integration;

use App\Enums\StaffRole;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class Phase28ContractTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_catalog_envelope_and_money_contract(): void
    {
        $product = Product::factory()->create([
            'name' => 'Contract Laptop',
            'slug' => 'contract-laptop',
            'status' => 'published',
            'published_at' => now(),
        ]);

        $list = $this->getJson('/api/v1/catalog/products')->assertOk()->json();
        $this->assertArrayHasKey('data', $list);
        $this->assertIsArray($list['data']);

        $show = $this->getJson('/api/v1/catalog/products/'.$product->slug)->assertOk()->json('data');
        $this->assertSame('Contract Laptop', $show['name']);
        $this->assertArrayHasKey('price', $show);
        $this->assertArrayHasKey('amount_minor', $show['price']);
        $this->assertArrayHasKey('currency_code', $show['price']);
        $this->assertContains($show['availability'], ['in_stock', 'low_stock', 'out_of_stock']);
        foreach ($show['variants'] as $variant) {
            $this->assertArrayNotHasKey('stock_available', $variant);
        }
    }

    public function test_cart_returns_token_in_body_and_header(): void
    {
        $response = $this->getJson('/api/v1/cart');
        $response->assertOk();
        $token = $response->json('data.cart_token');
        $this->assertNotEmpty($token);
        $this->assertNotEmpty($response->headers->get('X-Cart-Token'));
        $this->assertArrayHasKey('totals', $response->json('data'));
        $this->assertArrayHasKey('total_amount_minor', $response->json('data.totals'));
    }

    public function test_staff_auth_boundary_and_audit_permission(): void
    {
        $support = User::factory()->staff(StaffRole::Support)->create();
        $this->actingAs($support);
        $this->getJson('/api/v1/staff/settings')->assertForbidden();
        $this->getJson('/api/v1/staff/audit-events')->assertForbidden();

        $admin = User::factory()->staff(StaffRole::Admin)->create();
        $this->actingAs($admin);
        $this->getJson('/api/v1/staff/system-health')->assertOk()
            ->assertJsonPath('data.app', 'ok');
    }

    public function test_health_and_ready_contracts(): void
    {
        $this->getJson('/api/v1/health')->assertOk()->assertJsonPath('data.status', 'ok');
        $ready = $this->getJson('/api/v1/ready')->assertOk()->json();
        $this->assertTrue(isset($ready['data']['status']) || isset($ready['status']));
    }
}
