<?php

namespace Tests\Feature\Api\V1\Catalog;

use App\Enums\StaffRole;
use App\Models\InventoryBalance;
use App\Models\User;
use App\Models\Warehouse;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/**
 * Isolated sqlite walk of the existing catalog contracts. These rows are
 * labeled test fixtures and are not written to shared MySQL.
 */
class Cat1IsolatedAcceptanceTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_lifecycle_reaches_the_public_catalog_and_hides_unpublished_rows(): void
    {
        Storage::fake('public');
        Http::preventStrayRequests();

        $guest = $this->postJson('/api/v1/staff/catalog/products', ['name' => 'Nope']);
        $guest->assertUnauthorized();

        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $this->actingAs($manager);

        $category = $this->postJson('/api/v1/staff/catalog/categories', [
            'name' => 'QA CAT-1 Apparel',
            'description' => 'TEST FIXTURE. Not a commercial category.',
            'sort_order' => 1,
            'is_active' => true,
        ])->assertCreated()->json('data');

        $child = $this->postJson('/api/v1/staff/catalog/categories', [
            'name' => 'QA CAT-1 Shirts',
            'parent_id' => $category['id'],
        ])->assertCreated()->json('data');

        $this->patchJson('/api/v1/staff/catalog/categories/'.$category['id'], [
            'parent_id' => $child['id'],
        ])->assertStatus(422)->assertJsonPath('code', 'invalid_parent');

        $brand = $this->postJson('/api/v1/staff/catalog/brands', [
            'name' => 'QA CAT-1 House',
            'description' => 'TEST FIXTURE. Not a commercial brand.',
            'is_active' => true,
        ])->assertCreated()->json('data');

        $shirt = $this->postJson('/api/v1/staff/catalog/products', [
            'name' => 'QA CAT-1 Shirt',
            'summary' => 'TEST FIXTURE CAT-1. Not commercial inventory.',
            'description' => 'Isolated catalog acceptance shirt.',
            'brand_id' => $brand['id'],
            'category_id' => $child['id'],
            'seo_title' => 'QA CAT-1 Shirt',
            'seo_description' => 'Test fixture only.',
            'currency_code' => 'BDT',
            'variants' => [[
                'sku' => 'CAT1-BLK-M',
                'name' => 'Black / M',
                'price_amount_minor' => Money::toMinor(1500),
                'compare_at_amount_minor' => Money::toMinor(2200),
                'is_default' => true,
            ]],
        ])->assertCreated();
        $shirt->assertJsonPath('data.status', 'draft');
        $productId = $shirt->json('data.id');
        $variantId = $shirt->json('data.variants.0.id');

        $this->postJson('/api/v1/staff/catalog/products/'.$productId.'/variants', [
            'sku' => 'CAT1-SILK',
            'name' => 'Default',
            'price_amount_minor' => -1,
        ])->assertStatus(422);

        $this->post('/api/v1/staff/catalog/products/'.$productId.'/media', [
            'file' => UploadedFile::fake()->image('cat1.jpg', 40, 40),
            'alt_text' => 'QA CAT-1 fixture image',
            'is_primary' => true,
        ], ['Accept' => 'application/json'])->assertCreated();

        $this->post('/api/v1/staff/catalog/products/'.$productId.'/media', [
            'file' => UploadedFile::fake()->create('notes.pdf', 20, 'application/pdf'),
        ], ['Accept' => 'application/json'])->assertStatus(422);

        $this->getJson('/api/v1/catalog/products/'.$shirt->json('data.slug'))->assertNotFound();

        $this->postJson('/api/v1/staff/catalog/products/'.$productId.'/status', [
            'status' => 'published',
        ])->assertOk()->assertJsonPath('data.status', 'published');

        Warehouse::factory()->create(['is_default' => true, 'status' => 'active']);
        InventoryBalance::factory()->create([
            'product_variant_id' => $variantId,
            'on_hand' => 0,
            'reserved' => 0,
        ]);

        $public = $this->getJson('/api/v1/catalog/products?q=QA%20CAT-1')->assertOk();
        $card = collect($public->json('data'))->firstWhere('slug', $shirt->json('data.slug'));
        $this->assertNotNull($card);
        $this->assertSame(Money::toMinor(1500), $card['price']['amount_minor']);
        $this->assertSame(Money::toMinor(2200), $card['price']['compare_at_amount_minor']);
        $this->assertSame('BDT', $card['price']['currency_code']);
        $this->assertSame('out_of_stock', $card['availability']);
        $this->assertStringStartsWith('/storage/catalog/products/', $card['primary_image']['url']);
        $this->assertStringNotContainsString('8001', $card['primary_image']['url']);

        $token = $this->postJson('/api/v1/ai/sessions', ['locale' => 'bn'])->assertCreated()->json('data.session_token');
        $bangla = $this->postJson('/api/v1/ai/sessions/'.$token.'/chat', [
            'message' => 'আমাকে ৫০০০ টাকার মধ্যে পণ্য দেখাও।',
        ])->assertOk();
        $bangla->assertJsonPath('data.live_model_called', false);
        $this->assertContains($shirt->json('data.slug'), array_column($bangla->json('data.products'), 'slug'));

        $this->postJson('/api/v1/staff/catalog/products/'.$productId.'/status', [
            'status' => 'draft',
        ])->assertOk();
        $this->getJson('/api/v1/catalog/products/'.$shirt->json('data.slug'))->assertNotFound();

        $this->postJson('/api/v1/staff/catalog/products/'.$productId.'/status', [
            'status' => 'published',
        ])->assertOk();
        $this->postJson('/api/v1/staff/catalog/products/'.$productId.'/status', [
            'status' => 'archived',
        ])->assertOk()->assertJsonPath('data.status', 'archived');
        $this->getJson('/api/v1/catalog/products/'.$shirt->json('data.slug'))->assertNotFound();

        $this->deleteJson('/api/v1/staff/catalog/categories/'.$child['id'])
            ->assertStatus(422)
            ->assertJsonPath('code', 'category_has_products');
        $this->deleteJson('/api/v1/staff/catalog/brands/'.$brand['id'])
            ->assertStatus(422)
            ->assertJsonPath('code', 'brand_has_products');

        DB::flushQueryLog();
        DB::enableQueryLog();
        $started = microtime(true);
        $this->getJson('/api/v1/catalog/products')->assertOk();
        $elapsedMs = (int) round((microtime(true) - $started) * 1000);
        $queryCount = count(DB::getQueryLog());
        DB::disableQueryLog();
        $this->assertLessThan(25, $queryCount);
        $this->assertLessThan(2000, $elapsedMs);
    }
}
