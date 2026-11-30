<?php

namespace Tests\Feature\Api\V1\Commerce;

use App\Enums\StaffRole;
use App\Models\InventoryBalance;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use App\Models\Warehouse;
use App\Models\WishlistItem;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class WishlistApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_access_wishlist_api(): void
    {
        $this->getJson('/api/v1/wishlist')->assertUnauthorized();
        $this->postJson('/api/v1/wishlist/items', ['product_id' => 1])->assertUnauthorized();
    }

    public function test_staff_cannot_use_customer_wishlist(): void
    {
        $staff = User::factory()->staff(StaffRole::Manager)->create();
        $product = $this->seedPublishedProduct();

        $this->actingAs($staff)
            ->postJson('/api/v1/wishlist/items', ['product_id' => $product->id])
            ->assertForbidden();
    }

    public function test_customer_can_add_list_contains_remove_and_dedupe(): void
    {
        $customer = User::factory()->create();
        $product = $this->seedPublishedProduct();

        $this->actingAs($customer)
            ->postJson('/api/v1/wishlist/items', ['product_id' => $product->id])
            ->assertCreated()
            ->assertJsonPath('data.active', true)
            ->assertJsonPath('data.source', 'api');

        $this->actingAs($customer)
            ->postJson('/api/v1/wishlist/items', ['product_id' => $product->id])
            ->assertCreated();

        $this->assertSame(1, WishlistItem::query()->count());

        $this->actingAs($customer)
            ->getJson('/api/v1/wishlist')
            ->assertOk()
            ->assertJsonPath('data.items.0.productId', (string) $product->id)
            ->assertJsonCount(1, 'data.items');

        $this->actingAs($customer)
            ->getJson('/api/v1/wishlist/contains?product_id='.$product->id)
            ->assertOk()
            ->assertJsonPath('data.saved', true);

        $other = User::factory()->create();
        $this->actingAs($other)
            ->getJson('/api/v1/wishlist')
            ->assertOk()
            ->assertJsonCount(0, 'data.items');

        $this->actingAs($customer)
            ->deleteJson('/api/v1/wishlist/products/'.$product->id)
            ->assertOk()
            ->assertJsonCount(0, 'data.items');

        $this->assertSame(0, WishlistItem::query()->count());
    }

    public function test_sync_merges_guest_items_without_duplicates_and_skips_invalid(): void
    {
        $customer = User::factory()->create();
        $a = $this->seedPublishedProduct();
        $b = $this->seedPublishedProduct();
        $draft = Product::factory()->create(['status' => 'draft']);

        $this->actingAs($customer)
            ->postJson('/api/v1/wishlist/items', ['product_id' => $a->id])
            ->assertCreated();

        $this->actingAs($customer)
            ->postJson('/api/v1/wishlist/sync', [
                'items' => [
                    ['product_id' => $a->id],
                    ['product_id' => $b->id],
                    ['product_id' => $draft->id],
                    ['product_id' => 999999],
                ],
            ])
            ->assertOk()
            ->assertJsonCount(2, 'data.items');

        $this->assertSame(2, WishlistItem::query()->count());
    }

    public function test_cannot_remove_another_users_item(): void
    {
        $owner = User::factory()->create();
        $intruder = User::factory()->create();
        $product = $this->seedPublishedProduct();

        $created = $this->actingAs($owner)
            ->postJson('/api/v1/wishlist/items', ['product_id' => $product->id])
            ->assertCreated()
            ->json('data.item.id');

        $this->actingAs($intruder)
            ->deleteJson('/api/v1/wishlist/items/'.$created)
            ->assertStatus(404);
    }

    private function seedPublishedProduct(): Product
    {
        $warehouse = Warehouse::query()->where('is_default', true)->first()
            ?? Warehouse::factory()->create(['is_default' => true, 'status' => 'active']);
        $product = Product::factory()->create([
            'status' => 'published',
            'published_at' => now()->subHour(),
        ]);
        $variant = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'price_amount_minor' => Money::toMinor(500),
            'status' => 'active',
            'is_default' => true,
        ]);
        InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 10,
        ]);

        return $product;
    }
}
