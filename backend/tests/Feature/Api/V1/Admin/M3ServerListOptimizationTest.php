<?php

namespace Tests\Feature\Api\V1\Admin;

use App\Enums\StaffRole;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class M3ServerListOptimizationTest extends TestCase
{
    use RefreshDatabase;

    private function actingAsManager(): User
    {
        $user = User::factory()->staff(StaffRole::Manager)->create([
            'email' => 'm3-manager@shopmind.local',
            'password' => 'Password1',
        ]);
        $this->actingAs($user);

        return $user;
    }

    public function test_products_list_supports_pagination_search_filter_and_sort(): void
    {
        $this->actingAsManager();
        $brand = Brand::factory()->create(['name' => 'AcmeBrand']);
        $category = Category::factory()->create(['name' => 'Phones']);

        $alpha = Product::factory()->create([
            'name' => 'Alpha Phone',
            'status' => 'published',
            'brand_id' => $brand->id,
            'category_id' => $category->id,
            'default_price_amount_minor' => Money::toMinor(1000),
        ]);
        ProductVariant::factory()->create([
            'product_id' => $alpha->id,
            'sku' => 'SKU-ALPHA-1',
            'barcode' => 'BAR-ALPHA',
            'is_default' => true,
            'price_amount_minor' => Money::toMinor(1000),
        ]);

        $beta = Product::factory()->create([
            'name' => 'Beta Accessory',
            'status' => 'draft',
            'brand_id' => $brand->id,
            'category_id' => $category->id,
            'default_price_amount_minor' => Money::toMinor(500),
        ]);
        ProductVariant::factory()->create([
            'product_id' => $beta->id,
            'sku' => 'SKU-BETA-1',
            'is_default' => true,
            'price_amount_minor' => Money::toMinor(500),
        ]);

        $page = $this->getJson('/api/v1/staff/catalog/products?per_page=1&page=1&sort=name&dir=asc')
            ->assertOk();
        $this->assertCount(1, $page->json('data'));
        $this->assertSame(1, $page->json('meta.current_page'));
        $this->assertGreaterThanOrEqual(2, $page->json('meta.total'));
        $this->assertArrayNotHasKey('variants', $page->json('data.0'));
        $this->assertArrayNotHasKey('specifications', $page->json('data.0'));

        $this->getJson('/api/v1/staff/catalog/products?q=SKU-ALPHA')
            ->assertOk()
            ->assertJsonPath('data.0.id', $alpha->id);

        $this->getJson('/api/v1/staff/catalog/products?status=draft')
            ->assertOk()
            ->assertJsonPath('data.0.id', $beta->id);

        $this->getJson('/api/v1/staff/catalog/products?brand_id='.$brand->id.'&category_id='.$category->id)
            ->assertOk();

        $summary = $this->getJson('/api/v1/staff/catalog/products/summary')->assertOk();
        $this->assertGreaterThanOrEqual(2, $summary->json('data.total'));
    }

    public function test_orders_list_supports_pagination_and_search(): void
    {
        $this->actingAsManager();
        $customer = User::factory()->create(['name' => 'Sam Buyer', 'email' => 'sam@example.com']);

        Order::factory()->create([
            'order_number' => 'SM-M3-1001',
            'user_id' => $customer->id,
            'status' => 'placed',
            'payment_status' => 'pending',
            'total_amount_minor' => 15000,
        ]);
        Order::factory()->create([
            'order_number' => 'SM-M3-1002',
            'user_id' => $customer->id,
            'status' => 'delivered',
            'payment_status' => 'paid',
            'total_amount_minor' => 25000,
        ]);

        $list = $this->getJson('/api/v1/staff/orders?per_page=1&page=1&sort=order_number&dir=asc')
            ->assertOk();
        $this->assertCount(1, $list->json('data'));
        $this->assertArrayNotHasKey('items', $list->json('data.0'));
        $this->assertArrayHasKey('items_count', $list->json('data.0'));

        $this->getJson('/api/v1/staff/orders?q=SM-M3-1002')
            ->assertOk()
            ->assertJsonPath('data.0.order_number', 'SM-M3-1002');

        $this->getJson('/api/v1/staff/orders?status=placed')
            ->assertOk()
            ->assertJsonPath('data.0.order_number', 'SM-M3-1001');

        $this->getJson('/api/v1/staff/orders/summary')->assertOk()
            ->assertJsonPath('data.total', 2);
    }

    public function test_customers_list_supports_pagination_search_and_sort(): void
    {
        $this->actingAsManager();
        User::factory()->create(['name' => 'Ada Customer', 'email' => 'ada@example.com']);
        User::factory()->create(['name' => 'Ben Customer', 'email' => 'ben@example.com']);

        $page = $this->getJson('/api/v1/staff/crm/customers?per_page=1&page=1&sort=email&dir=asc')
            ->assertOk();
        $payload = $page->json('data');
        $rows = is_array($payload) && array_is_list($payload)
            ? $payload
            : ($payload['data'] ?? []);
        $this->assertCount(1, $rows);

        $this->getJson('/api/v1/staff/crm/customers?q=ada@example.com')
            ->assertOk();

        $this->getJson('/api/v1/staff/crm/customers/summary')->assertOk()
            ->assertJsonPath('data.total', 2);
    }

    public function test_products_rejects_oversized_page_and_unknown_sort_falls_back(): void
    {
        $this->actingAsManager();
        Product::factory()->create(['name' => 'Sort Safe']);

        $this->getJson('/api/v1/staff/catalog/products?per_page=500&sort=drop_table')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 100);
    }
}
