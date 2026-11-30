<?php

namespace Tests\Feature\Api\V1\Ai;

use App\Models\Brand;
use App\Models\Category;
use App\Models\InventoryBalance;
use App\Models\Product;
use App\Models\ProductMedia;
use App\Models\ProductVariant;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/**
 * Isolated sqlite fixtures for AI-1E. These rows are not merchant inventory
 * and are not written to the shared MySQL database.
 */
class Ai1eIsolatedCatalogAcceptanceTest extends TestCase
{
    use RefreshDatabase;

    public function test_isolated_fixtures_cover_catalog_chat_images_and_cart(): void
    {
        Http::preventStrayRequests();

        $apparel = Category::factory()->create([
            'name' => 'QA-1E Apparel',
            'slug' => 'qa-1e-apparel',
            'is_active' => true,
        ]);
        $home = Category::factory()->create([
            'name' => 'Home',
            'slug' => 'qa-1e-home',
            'is_active' => true,
        ]);
        $brand = Brand::factory()->create([
            'name' => 'QA-1E House',
            'slug' => 'qa-1e-house',
            'is_active' => true,
        ]);

        $shirt = Product::factory()->create([
            'name' => 'QA-1E Shirt Under 2000',
            'slug' => 'qa-1e-shirt-under-2000',
            'status' => 'published',
            'published_at' => now()->subHour(),
            'category_id' => $apparel->id,
            'brand_id' => $brand->id,
            'default_price_amount_minor' => Money::toMinor(1500),
            'summary' => 'TEST FIXTURE QA-1E. Not commercial inventory.',
        ]);
        $blackS = ProductVariant::factory()->create([
            'product_id' => $shirt->id,
            'name' => 'Black / S',
            'sku' => 'QA-1E-BLK-S',
            'price_amount_minor' => Money::toMinor(1500),
            'status' => 'active',
            'is_default' => false,
        ]);
        $blackM = ProductVariant::factory()->create([
            'product_id' => $shirt->id,
            'name' => 'Black / M',
            'sku' => 'QA-1E-BLK-M',
            'price_amount_minor' => Money::toMinor(1500),
            'status' => 'active',
            'is_default' => true,
        ]);
        InventoryBalance::factory()->create(['product_variant_id' => $blackS->id, 'on_hand' => 10, 'reserved' => 0]);
        InventoryBalance::factory()->create(['product_variant_id' => $blackM->id, 'on_hand' => 10, 'reserved' => 0]);
        ProductMedia::query()->create([
            'product_id' => $shirt->id,
            'path' => 'qa-1e/shirt.jpg',
            'alt_text' => 'QA-1E fixture image',
            'kind' => 'image',
            'is_primary' => true,
            'sort_order' => 0,
        ]);

        $sale = Product::factory()->create([
            'name' => 'QA-1E Sale Shirt',
            'slug' => 'qa-1e-sale-shirt',
            'status' => 'published',
            'published_at' => now()->subHour(),
            'category_id' => $apparel->id,
            'brand_id' => $brand->id,
            'default_price_amount_minor' => Money::toMinor(1800),
            'summary' => 'TEST FIXTURE QA-1E. Not commercial inventory.',
        ]);
        ProductVariant::factory()->create([
            'product_id' => $sale->id,
            'name' => 'Default',
            'sku' => 'QA-1E-SALE',
            'price_amount_minor' => Money::toMinor(1800),
            'compare_at_amount_minor' => Money::toMinor(2500),
            'status' => 'active',
            'is_default' => true,
        ]);
        InventoryBalance::factory()->create(['product_variant_id' => $sale->variants()->value('id'), 'on_hand' => 10, 'reserved' => 0]);

        $silk = Product::factory()->create([
            'name' => 'QA-1E Silk Shirt',
            'slug' => 'qa-1e-silk-shirt',
            'status' => 'published',
            'published_at' => now()->subHour(),
            'category_id' => $apparel->id,
            'brand_id' => $brand->id,
            'default_price_amount_minor' => Money::toMinor(4000),
            'summary' => 'TEST FIXTURE QA-1E. Not commercial inventory.',
        ]);
        ProductVariant::factory()->create([
            'product_id' => $silk->id,
            'sku' => 'QA-1E-SILK',
            'price_amount_minor' => Money::toMinor(4000),
            'status' => 'active',
            'is_default' => true,
        ]);
        InventoryBalance::factory()->create(['product_variant_id' => $silk->variants()->value('id'), 'on_hand' => 10, 'reserved' => 0]);

        $soldOut = Product::factory()->create([
            'name' => 'QA-1E Sold Out Shirt',
            'slug' => 'qa-1e-sold-out',
            'status' => 'published',
            'published_at' => now()->subHour(),
            'category_id' => $apparel->id,
            'brand_id' => $brand->id,
            'default_price_amount_minor' => Money::toMinor(900),
            'summary' => 'TEST FIXTURE QA-1E. Not commercial inventory.',
        ]);
        $soldVariant = ProductVariant::factory()->create([
            'product_id' => $soldOut->id,
            'name' => 'Black / M',
            'sku' => 'QA-1E-OOS',
            'price_amount_minor' => Money::toMinor(900),
            'status' => 'active',
            'is_default' => true,
        ]);
        InventoryBalance::factory()->create(['product_variant_id' => $soldVariant->id, 'on_hand' => 0, 'reserved' => 0]);

        $lamp = Product::factory()->create([
            'name' => 'QA-1E Lamp',
            'slug' => 'qa-1e-lamp',
            'status' => 'published',
            'published_at' => now()->subHour(),
            'category_id' => $home->id,
            'brand_id' => $brand->id,
            'default_price_amount_minor' => Money::toMinor(3200),
            'summary' => 'TEST FIXTURE QA-1E. Not commercial inventory.',
        ]);
        ProductVariant::factory()->create([
            'product_id' => $lamp->id,
            'sku' => 'QA-1E-LAMP',
            'price_amount_minor' => Money::toMinor(3200),
            'status' => 'active',
            'is_default' => true,
        ]);
        InventoryBalance::factory()->create(['product_variant_id' => $lamp->variants()->value('id'), 'on_hand' => 10, 'reserved' => 0]);

        $draft = Product::factory()->create([
            'name' => 'QA-1E Draft Shirt',
            'slug' => 'qa-1e-draft-shirt',
            'status' => 'draft',
            'published_at' => null,
            'category_id' => $apparel->id,
            'default_price_amount_minor' => Money::toMinor(100),
            'summary' => 'TEST FIXTURE QA-1E. Not commercial inventory.',
        ]);
        $draftVariant = ProductVariant::factory()->create([
            'product_id' => $draft->id,
            'sku' => 'QA-1E-DRAFT',
            'price_amount_minor' => Money::toMinor(100),
            'status' => 'active',
            'is_default' => true,
        ]);

        $inactive = ProductVariant::factory()->create([
            'product_id' => $shirt->id,
            'name' => 'Black / L',
            'sku' => 'QA-1E-INACTIVE',
            'price_amount_minor' => Money::toMinor(1500),
            'status' => 'inactive',
            'is_default' => false,
        ]);

        $list = $this->getJson('/api/v1/catalog/products')->assertOk();
        $slugs = collect($list->json('data'))->pluck('slug');
        $this->assertTrue($slugs->contains('qa-1e-shirt-under-2000'));
        $this->assertFalse($slugs->contains('qa-1e-draft-shirt'));

        $card = collect($list->json('data'))->firstWhere('slug', 'qa-1e-shirt-under-2000');
        $this->assertSame(Money::toMinor(1500), $card['price']['amount_minor']);
        $this->assertSame(Storage::disk('public')->url('qa-1e/shirt.jpg'), $card['primary_image']['url']);
        $this->assertStringStartsWith(rtrim((string) config('app.url'), '/').'/storage/', $card['primary_image']['url']);

        $this->getJson('/api/v1/catalog/products/qa-1e-draft-shirt')->assertNotFound();
        $this->getJson('/api/v1/catalog/products/qa-1e-shirt-under-2000')
            ->assertOk()
            ->assertJsonPath('data.slug', 'qa-1e-shirt-under-2000');

        $under = $this->getJson('/api/v1/catalog/products?max_price='.Money::toMinor(2000))->assertOk();
        $underSlugs = collect($under->json('data'))->pluck('slug');
        $this->assertTrue($underSlugs->contains('qa-1e-shirt-under-2000'));
        $this->assertFalse($underSlugs->contains('qa-1e-lamp'));

        $this->getJson('/api/v1/catalog/products?category=qa-1e-home')
            ->assertOk()
            ->assertJsonPath('data.0.slug', 'qa-1e-lamp');
        $this->getJson('/api/v1/catalog/products?brand=qa-1e-house&per_page=1')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('meta.total', 5)
            ->assertJsonPath('meta.last_page', 5);
        $saleList = $this->getJson('/api/v1/catalog/products?on_sale=1')->assertOk();
        $this->assertSame(['qa-1e-sale-shirt'], collect($saleList->json('data'))->pluck('slug')->all());
        $this->assertSame(Money::toMinor(2500), $saleList->json('data.0.price.compare_at_amount_minor'));

        $session = $this->postJson('/api/v1/ai/sessions', ['locale' => 'en'])->assertCreated()->json('data.session_token');
        $underChat = $this->chat($session, 'Show me shirts under ৳2,000.');
        $this->assertSame(false, $underChat['live_model_called']);
        $this->assertSame('sandbox', $underChat['provider_mode']);
        $this->assertEqualsCanonicalizing(
            ['qa-1e-shirt-under-2000', 'qa-1e-sale-shirt', 'qa-1e-sold-out'],
            collect($underChat['products'])->pluck('slug')->all(),
        );
        $shirtCard = collect($underChat['products'])->firstWhere('slug', 'qa-1e-shirt-under-2000');
        $this->assertSame($blackM->id, collect($shirtCard['variants'])->firstWhere('sku', 'QA-1E-BLK-M')['id']);
        $this->assertSame(Money::toMinor(1500), $shirtCard['price_amount_minor']);

        $under5 = $this->chat($session, 'Show me shirts under ৳5,000.');
        $this->assertEqualsCanonicalizing(
            ['qa-1e-shirt-under-2000', 'qa-1e-sale-shirt', 'qa-1e-sold-out', 'qa-1e-silk-shirt'],
            collect($under5['products'])->pluck('slug')->all(),
        );

        $bangla = $this->chat($session, 'আমাকে ৫০০০ টাকার মধ্যে শার্ট দেখাও।');
        $this->assertContains('qa-1e-shirt-under-2000', collect($bangla['products'])->pluck('slug')->all());
        $this->assertNotContains('qa-1e-lamp', collect($bangla['products'])->pluck('slug')->all());

        $black = $this->chat($session, 'Black shirt size M.');
        $this->assertContains('qa-1e-shirt-under-2000', collect($black['products'])->pluck('slug')->all());

        $saleSession = $this->postJson('/api/v1/ai/sessions', ['locale' => 'en'])->assertCreated()->json('data.session_token');
        $onSale = $this->chat($saleSession, 'Show products on sale.');
        $this->assertSame(['qa-1e-sale-shirt'], collect($onSale['products'])->pluck('slug')->all());

        $availableSession = $this->postJson('/api/v1/ai/sessions', ['locale' => 'en'])->assertCreated()->json('data.session_token');
        $available = $this->chat($availableSession, 'Show available products.');
        $this->assertNotContains('qa-1e-sold-out', collect($available['products'])->pluck('slug')->all());
        $this->assertContains('qa-1e-lamp', collect($available['products'])->pluck('slug')->all());

        $categorySession = $this->postJson('/api/v1/ai/sessions', ['locale' => 'en'])->assertCreated()->json('data.session_token');
        $category = $this->chat($categorySession, 'Show products from Home.');
        $this->assertSame(['qa-1e-lamp'], collect($category['products'])->pluck('slug')->all());

        $compareSession = $this->postJson('/api/v1/ai/sessions', ['locale' => 'en'])->assertCreated()->json('data.session_token');
        $compare = $this->chat($compareSession, 'Compare QA-1E Shirt Under 2000 vs QA-1E Sale Shirt.');
        $this->assertSame('compare', $compare['intent']);
        $this->assertSame(false, $compare['live_model_called']);
        $this->assertSame([], $compare['products']);

        $compared = $this->postJson('/api/v1/ai/compare', [
            'product_ids' => [$shirt->id, $sale->id],
        ])->assertOk();
        $comparedIds = collect($compared->json('data.products'))->pluck('id');
        $this->assertTrue($comparedIds->contains($shirt->id));
        $this->assertTrue($comparedIds->contains($sale->id));

        $none = $this->chat($compareSession, 'zzzznotaproduct999');
        $this->assertSame([], $none['products']);
        $this->assertSame(false, $none['live_model_called']);

        $added = $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $blackM->id,
            'quantity' => 1,
        ])->assertOk();
        $token = $added->headers->get('X-Cart-Token');
        $added->assertJsonPath('data.items.0.product_variant_id', $blackM->id)
            ->assertJsonPath('data.items.0.sku', 'QA-1E-BLK-M')
            ->assertJsonPath('data.items.0.unit_price_amount_minor', Money::toMinor(1500))
            ->assertJsonPath('data.items.0.quantity', 1);
        $itemId = $added->json('data.items.0.id');

        $this->withHeader('X-Cart-Token', $token)
            ->patchJson('/api/v1/cart/items/'.$itemId, ['quantity' => 2])
            ->assertOk()
            ->assertJsonPath('data.items.0.quantity', 2)
            ->assertJsonPath('data.items.0.unit_price_amount_minor', Money::toMinor(1500));

        $this->withHeader('X-Cart-Token', $token)
            ->deleteJson('/api/v1/cart/items/'.$itemId)
            ->assertOk()
            ->assertJsonPath('data.items', []);

        $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $draftVariant->id,
            'quantity' => 1,
        ])->assertStatus(422)->assertJsonPath('code', 'product_unavailable');

        $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $inactive->id,
            'quantity' => 1,
        ])->assertStatus(422)->assertJsonPath('code', 'variant_unavailable');

        $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => 999999,
            'quantity' => 1,
        ])->assertStatus(422)->assertJsonValidationErrors(['product_variant_id']);

        $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $soldVariant->id,
            'quantity' => 1,
        ])->assertOk();
    }

    /**
     * @return array<string, mixed>
     */
    private function chat(string $token, string $message): array
    {
        return $this->postJson('/api/v1/ai/sessions/'.$token.'/chat', [
            'message' => $message,
        ])->assertOk()->json('data');
    }
}
