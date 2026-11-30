<?php

namespace Tests\Feature\Api\V1\Admin;

use App\Enums\StaffRole;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class M4ProductPimTest extends TestCase
{
    use RefreshDatabase;

    private function actingAsManager(): User
    {
        $user = User::factory()->staff(StaffRole::Manager)->create([
            'email' => 'm4-manager@shopmind.local',
            'password' => 'Password1',
        ]);
        $this->actingAs($user);

        return $user;
    }

    public function test_product_update_persists_pim_fields_and_variant_cost(): void
    {
        $this->actingAsManager();
        $brand = Brand::factory()->create();
        $category = Category::factory()->create();
        $extra = Category::factory()->create();

        $product = Product::factory()->create([
            'brand_id' => $brand->id,
            'category_id' => $category->id,
            'name' => 'PIM Phone',
        ]);
        $variant = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'sku' => 'M4-SKU-1',
            'is_default' => true,
            'price_amount_minor' => Money::toMinor(1000),
        ]);

        $this->patchJson('/api/v1/staff/catalog/products/'.$product->id, [
            'name' => 'PIM Phone Pro',
            'slug' => 'pim-phone-pro',
            'seo_title' => 'PIM Phone Pro SEO',
            'seo_description' => 'SEO description',
            'is_featured' => true,
            'tax_class' => 'standard',
            'shipping_class' => 'parcel',
            'package_weight_grams' => 450,
            'length_mm' => 160,
            'width_mm' => 75,
            'height_mm' => 8,
            'is_fragile' => true,
            'warranty_months' => 12,
            'additional_category_ids' => [$extra->id],
            'search_visibility' => true,
        ])->assertOk()
            ->assertJsonPath('data.seo_title', 'PIM Phone Pro SEO')
            ->assertJsonPath('data.tax_class', 'standard')
            ->assertJsonPath('data.package_weight_grams', 450)
            ->assertJsonPath('data.is_fragile', true);

        $this->patchJson('/api/v1/staff/catalog/products/'.$product->id.'/variants/'.$variant->id, [
            'price_amount_minor' => Money::toMinor(1200),
            'compare_at_amount_minor' => Money::toMinor(1500),
            'cost_amount_minor' => Money::toMinor(700),
            'weight_grams' => 200,
        ])->assertOk()
            ->assertJsonPath('data.cost_amount_minor', Money::toMinor(700))
            ->assertJsonPath('data.price_amount_minor', Money::toMinor(1200));

        $this->assertDatabaseHas('category_product', [
            'product_id' => $product->id,
            'category_id' => $extra->id,
        ]);
    }

    public function test_relations_duplicate_and_ai_suggest_sandbox(): void
    {
        $this->actingAsManager();
        $a = Product::factory()->create(['name' => 'Alpha', 'slug' => 'alpha-m4']);
        $b = Product::factory()->create(['name' => 'Beta', 'slug' => 'beta-m4']);
        ProductVariant::factory()->create([
            'product_id' => $a->id,
            'sku' => 'ALPHA-M4',
            'is_default' => true,
            'price_amount_minor' => 10000,
        ]);

        $this->putJson('/api/v1/staff/catalog/products/'.$a->id.'/relations', [
            'relations' => [
                ['related_product_id' => $b->id, 'relation_type' => 'related', 'sort_order' => 0],
                ['related_product_id' => $b->id, 'relation_type' => 'upsell', 'sort_order' => 1],
            ],
        ])->assertOk()
            ->assertJsonCount(2, 'data.relations');

        $this->putJson('/api/v1/staff/catalog/products/'.$a->id.'/relations', [
            'relations' => [
                ['related_product_id' => $a->id, 'relation_type' => 'related'],
            ],
        ])->assertStatus(422);

        $dup = $this->postJson('/api/v1/staff/catalog/products/'.$a->id.'/duplicate')
            ->assertCreated()
            ->assertJsonPath('data.status', 'draft');
        $this->assertNotSame($a->slug, $dup->json('data.slug'));

        config(['shopmind.ai.default_provider' => 'sandbox']);
        $this->postJson('/api/v1/staff/catalog/products/'.$a->id.'/ai-suggest', [
            'kind' => 'description',
        ])->assertOk()
            ->assertJsonPath('data.available', true)
            ->assertJsonPath('data.ai_content_status', 'pending_review');
    }

    public function test_variant_referenced_by_order_cannot_be_deleted(): void
    {
        $this->actingAsManager();
        $product = Product::factory()->create();
        $variant = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'sku' => 'ORD-REF-1',
            'is_default' => true,
            'price_amount_minor' => 5000,
        ]);
        $order = Order::factory()->create();
        OrderItem::query()->create([
            'order_id' => $order->id,
            'product_variant_id' => $variant->id,
            'sku' => $variant->sku,
            'name_snapshot' => $variant->name,
            'quantity' => 1,
            'unit_price_amount_minor' => 5000,
            'line_total_amount_minor' => 5000,
            'currency_code' => 'BDT',
        ]);

        $this->deleteJson('/api/v1/staff/catalog/products/'.$product->id.'/variants/'.$variant->id)
            ->assertStatus(422)
            ->assertJsonPath('code', 'variant_in_orders');
    }

    public function test_list_dto_still_omits_heavy_graphs(): void
    {
        $this->actingAsManager();
        Product::factory()->create(['name' => 'List Slim']);
        $list = $this->getJson('/api/v1/staff/catalog/products?per_page=10')->assertOk();
        $row = $list->json('data.0');
        $this->assertIsArray($row);
        $this->assertArrayNotHasKey('variants', $row);
        $this->assertArrayNotHasKey('specifications', $row);
    }
}
