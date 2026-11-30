<?php

namespace Tests\Feature\Api\V1\Catalog;

use App\Enums\ProductStatus;
use App\Enums\VariantStatus;
use App\Models\Category;
use App\Models\ConsentRecord;
use App\Models\InventoryBalance;
use App\Models\Product;
use App\Models\ProductRelation;
use App\Models\ProductVariant;
use App\Models\User;
use App\Models\Warehouse;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RecFinalRecommendationsTest extends TestCase
{
    use RefreshDatabase;

    private function publishProduct(array $attrs = []): Product
    {
        $product = Product::factory()->create(array_merge([
            'status' => ProductStatus::Published,
            'published_at' => now()->subHour(),
            'ai_recommendation_eligible' => true,
            'default_price_amount_minor' => Money::toMinor(1000),
        ], $attrs));

        ProductVariant::factory()->create([
            'product_id' => $product->id,
            'sku' => 'SKU-REC-'.$product->id,
            'price_amount_minor' => Money::toMinor(1000),
            'is_default' => true,
            'status' => VariantStatus::Active,
        ]);

        return $product->fresh(['variants']);
    }

    public function test_pdp_recommendations_rank_related_exclude_ineligible_and_dedupe(): void
    {
        $category = Category::factory()->create(['is_active' => true]);
        $seed = $this->publishProduct([
            'slug' => 'rec-seed',
            'name' => 'Seed Product',
            'category_id' => $category->id,
        ]);
        $related = $this->publishProduct([
            'slug' => 'rec-related',
            'name' => 'Related Product',
            'category_id' => $category->id,
        ]);
        $sameCat = $this->publishProduct([
            'slug' => 'rec-same-cat',
            'name' => 'Same Category',
            'category_id' => $category->id,
        ]);
        $draft = Product::factory()->draft()->create([
            'slug' => 'rec-draft',
            'category_id' => $category->id,
        ]);
        $ineligible = $this->publishProduct([
            'slug' => 'rec-ineligible',
            'name' => 'Ineligible',
            'category_id' => $category->id,
            'ai_recommendation_eligible' => false,
        ]);

        ProductRelation::query()->create([
            'product_id' => $seed->id,
            'related_product_id' => $related->id,
            'relation_type' => ProductRelation::TYPE_RELATED,
            'sort_order' => 0,
        ]);
        // Duplicate relation should not duplicate output.
        ProductRelation::query()->create([
            'product_id' => $seed->id,
            'related_product_id' => $related->id,
            'relation_type' => ProductRelation::TYPE_CROSS_SELL,
            'sort_order' => 1,
        ]);
        ProductRelation::query()->create([
            'product_id' => $seed->id,
            'related_product_id' => $draft->id,
            'relation_type' => ProductRelation::TYPE_RELATED,
            'sort_order' => 2,
        ]);
        ProductRelation::query()->create([
            'product_id' => $seed->id,
            'related_product_id' => $ineligible->id,
            'relation_type' => ProductRelation::TYPE_RELATED,
            'sort_order' => 3,
        ]);

        $res = $this->getJson('/api/v1/catalog/products/rec-seed/recommendations?limit=8')
            ->assertOk()
            ->assertJsonPath('data.confidence_is_calibrated', false)
            ->assertJsonPath('data.personalized', false);

        $slugs = collect($res->json('data.products'))->pluck('slug');
        $this->assertTrue($slugs->contains('rec-related'));
        $this->assertTrue($slugs->contains('rec-same-cat'));
        $this->assertFalse($slugs->contains('rec-seed'));
        $this->assertFalse($slugs->contains('rec-draft'));
        $this->assertFalse($slugs->contains('rec-ineligible'));
        $this->assertSame(1, $slugs->filter(fn ($s) => $s === 'rec-related')->count());
        $this->assertSame('related', $res->json('data.products.0.recommendation_reason'));
    }

    public function test_oos_with_tracked_inventory_excluded_from_recommendations(): void
    {
        $category = Category::factory()->create(['is_active' => true]);
        $seed = $this->publishProduct(['slug' => 'rec-oos-seed', 'category_id' => $category->id]);
        $oos = $this->publishProduct(['slug' => 'rec-oos', 'category_id' => $category->id, 'is_featured' => true]);
        $ok = $this->publishProduct(['slug' => 'rec-ok', 'category_id' => $category->id, 'is_featured' => true]);

        $warehouse = Warehouse::factory()->create();
        InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $oos->variants->first()->id,
            'on_hand' => 0,
            'reserved' => 0,
        ]);
        InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $ok->variants->first()->id,
            'on_hand' => 10,
            'reserved' => 0,
        ]);

        ProductRelation::query()->create([
            'product_id' => $seed->id,
            'related_product_id' => $oos->id,
            'relation_type' => ProductRelation::TYPE_RELATED,
            'sort_order' => 0,
        ]);
        ProductRelation::query()->create([
            'product_id' => $seed->id,
            'related_product_id' => $ok->id,
            'relation_type' => ProductRelation::TYPE_RELATED,
            'sort_order' => 1,
        ]);

        $slugs = collect(
            $this->getJson('/api/v1/catalog/products/rec-oos-seed/recommendations')->assertOk()->json('data.products')
        )->pluck('slug');

        $this->assertTrue($slugs->contains('rec-ok'));
        $this->assertFalse($slugs->contains('rec-oos'));
    }

    public function test_guest_context_is_not_personalized_consent_gates_boost(): void
    {
        $this->publishProduct(['slug' => 'rec-home-a', 'is_featured' => true]);
        $this->publishProduct(['slug' => 'rec-home-b', 'is_featured' => true]);

        $guest = $this->getJson('/api/v1/catalog/recommendations?context=home&limit=4')
            ->assertOk()
            ->json('data');
        $this->assertFalse($guest['personalized']);
        $this->assertNotEmpty($guest['products']);

        $user = User::factory()->create();
        ConsentRecord::query()->create([
            'user_id' => $user->id,
            'purpose' => 'personalization',
            'status' => 'granted',
            'source' => 'test',
            'captured_at' => now(),
        ]);

        $authed = $this->actingAs($user)
            ->getJson('/api/v1/catalog/recommendations?context=home&limit=4')
            ->assertOk()
            ->json('data');
        $this->assertTrue($authed['personalized']);
        $this->assertFalse($authed['confidence_is_calibrated']);
    }
}
