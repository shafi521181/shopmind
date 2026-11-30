<?php

namespace Tests\Feature\Api\V1\Catalog;

use App\Enums\ProductStatus;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductVariant;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicCatalogPaginationTest extends TestCase
{
    use RefreshDatabase;

    private function publishedProduct(array $attributes = [], array $variant = []): Product
    {
        $product = Product::factory()->create(array_merge([
            'status' => ProductStatus::Published,
            'published_at' => now()->subHour(),
            'default_price_amount_minor' => 100000,
        ], $attributes));
        ProductVariant::factory()->create(array_merge([
            'product_id' => $product->id,
            'price_amount_minor' => 100000,
            'is_default' => true,
        ], $variant));

        return $product;
    }

    public function test_pages_are_disjoint_and_complete_when_sort_keys_tie(): void
    {
        $publishedAt = now()->subDay();
        for ($i = 0; $i < 25; $i++) {
            $this->publishedProduct(['published_at' => $publishedAt]);
        }

        $seen = [];
        foreach ([1, 2, 3] as $page) {
            $response = $this->getJson("/api/v1/catalog/products?per_page=12&page={$page}")
                ->assertOk()
                ->assertJsonPath('meta.total', 25)
                ->assertJsonPath('meta.per_page', 12)
                ->assertJsonPath('meta.last_page', 3)
                ->assertJsonPath('meta.current_page', $page);
            $seen = array_merge($seen, collect($response->json('data'))->pluck('id')->all());
        }

        $this->assertCount(25, $seen);
        $this->assertCount(25, array_unique($seen));
        $this->assertCount(1, $this->getJson('/api/v1/catalog/products?per_page=12&page=3')->json('data'));
    }

    public function test_on_sale_only_returns_active_discounted_products(): void
    {
        $sale = $this->publishedProduct(['slug' => 'on-sale'], ['compare_at_amount_minor' => 150000]);
        $this->publishedProduct(['slug' => 'full-price']);
        $this->publishedProduct(['slug' => 'expired-sale'], [
            'compare_at_amount_minor' => 150000,
            'sale_ends_at' => now()->subDay(),
        ]);
        $this->publishedProduct(['slug' => 'future-sale'], [
            'compare_at_amount_minor' => 150000,
            'sale_starts_at' => now()->addDay(),
        ]);

        $response = $this->getJson('/api/v1/catalog/products?on_sale=1&per_page=12')
            ->assertOk()
            ->assertJsonPath('meta.total', 1);

        $this->assertSame([$sale->slug], collect($response->json('data'))->pluck('slug')->all());
        $this->assertSame(4, $this->getJson('/api/v1/catalog/products')->json('meta.total'));
    }

    public function test_comma_separated_brands_filter_matches_any(): void
    {
        $alpha = Brand::factory()->create(['slug' => 'alpha', 'is_active' => true]);
        $beta = Brand::factory()->create(['slug' => 'beta', 'is_active' => true]);
        $gamma = Brand::factory()->create(['slug' => 'gamma', 'is_active' => true]);
        $category = Category::factory()->create(['is_active' => true]);
        foreach ([$alpha, $beta, $gamma] as $brand) {
            $this->publishedProduct(['brand_id' => $brand->id, 'category_id' => $category->id, 'slug' => "p-{$brand->slug}"]);
        }

        $slugs = collect($this->getJson('/api/v1/catalog/products?brand=alpha,beta')->assertOk()->json('data'))
            ->pluck('slug')->sort()->values()->all();
        $this->assertSame(['p-alpha', 'p-beta'], $slugs);

        $this->getJson('/api/v1/catalog/products?brand=alpha')->assertJsonPath('meta.total', 1);
        $this->getJson('/api/v1/catalog/products?brand=missing')->assertJsonPath('meta.total', 0);
    }
}
