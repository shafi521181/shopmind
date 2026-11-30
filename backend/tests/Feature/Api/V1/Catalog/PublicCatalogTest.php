<?php

namespace Tests\Feature\Api\V1\Catalog;

use App\Enums\ProductStatus;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicCatalogTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_listing_excludes_drafts_and_omits_stock(): void
    {
        $category = Category::factory()->create(['slug' => 'laptops', 'is_active' => true]);
        $brand = Brand::factory()->create(['slug' => 'nova-tech', 'is_active' => true]);

        $published = Product::factory()->create([
            'name' => 'Published Laptop',
            'slug' => 'published-laptop',
            'status' => ProductStatus::Published,
            'published_at' => now()->subMinute(),
            'category_id' => $category->id,
            'brand_id' => $brand->id,
            'default_price_amount_minor' => Money::toMinor(15000),
        ]);
        ProductVariant::factory()->create([
            'product_id' => $published->id,
            'sku' => 'SKU-PUB-001',
            'price_amount_minor' => Money::toMinor(15000),
            'is_default' => true,
        ]);

        Product::factory()->draft()->create([
            'name' => 'Secret Draft',
            'slug' => 'secret-draft',
            'category_id' => $category->id,
        ]);

        $response = $this->getJson('/api/v1/catalog/products');

        $response->assertOk()
            ->assertJsonPath('data.0.slug', 'published-laptop')
            ->assertJsonPath('data.0.price.currency_code', 'BDT')
            ->assertJsonPath('data.0.price.amount_minor', Money::toMinor(15000))
            ->assertJsonMissingPath('data.0.stock')
            ->assertJsonMissingPath('data.0.status');

        $slugs = collect($response->json('data'))->pluck('slug');
        $this->assertFalse($slugs->contains('secret-draft'));
    }

    public function test_public_detail_returns_404_for_draft(): void
    {
        Product::factory()->draft()->create(['slug' => 'hidden-draft']);

        $this->getJson('/api/v1/catalog/products/hidden-draft')
            ->assertNotFound()
            ->assertJsonPath('code', 'not_found');
    }

    public function test_public_detail_includes_seo_and_variants_without_inventory(): void
    {
        $product = Product::factory()->create([
            'slug' => 'seo-phone',
            'status' => ProductStatus::Published,
            'published_at' => now()->subHour(),
            'seo_title' => 'SEO Phone Title',
            'seo_description' => 'Fictional SEO description for tests.',
        ]);
        ProductVariant::factory()->create([
            'product_id' => $product->id,
            'sku' => 'SKU-SEO-1',
            'price_amount_minor' => Money::toMinor(9999),
            'is_default' => true,
        ]);

        $this->getJson('/api/v1/catalog/products/seo-phone')
            ->assertOk()
            ->assertJsonPath('data.seo.title', 'SEO Phone Title')
            ->assertJsonPath('data.variants.0.sku', 'SKU-SEO-1')
            ->assertJsonMissingPath('data.variants.0.available_quantity')
            ->assertJsonMissingPath('data.status');
    }

    public function test_categories_and_brands_list_active_only(): void
    {
        Category::factory()->create(['name' => 'Active Cat', 'slug' => 'active-cat', 'is_active' => true]);
        Category::factory()->create(['name' => 'Inactive Cat', 'slug' => 'inactive-cat', 'is_active' => false]);
        Brand::factory()->create(['name' => 'Active Brand', 'slug' => 'active-brand', 'is_active' => true]);
        Brand::factory()->create(['name' => 'Inactive Brand', 'slug' => 'inactive-brand', 'is_active' => false]);

        $cats = $this->getJson('/api/v1/catalog/categories')->assertOk()->json('data');
        $this->assertTrue(collect($cats)->contains(fn ($c) => $c['slug'] === 'active-cat'));
        $this->assertFalse(collect($cats)->contains(fn ($c) => $c['slug'] === 'inactive-cat'));

        $brands = $this->getJson('/api/v1/catalog/brands')->assertOk()->json('data');
        $this->assertTrue(collect($brands)->contains(fn ($b) => $b['slug'] === 'active-brand'));
        $this->assertFalse(collect($brands)->contains(fn ($b) => $b['slug'] === 'inactive-brand'));
    }

    public function test_facets_contract_shape(): void
    {
        $category = Category::factory()->create(['is_active' => true]);
        $brand = Brand::factory()->create(['is_active' => true]);
        $product = Product::factory()->create([
            'status' => ProductStatus::Published,
            'published_at' => now()->subMinute(),
            'category_id' => $category->id,
            'brand_id' => $brand->id,
            'default_price_amount_minor' => 10000,
        ]);
        ProductVariant::factory()->create(['product_id' => $product->id, 'price_amount_minor' => 10000]);

        $this->getJson('/api/v1/catalog/facets')
            ->assertOk()
            ->assertJsonStructure([
                'data' => [
                    'categories',
                    'brands',
                    'price' => ['min_minor', 'max_minor', 'currency_code'],
                    'attributes',
                ],
            ]);
    }
}
