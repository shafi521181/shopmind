<?php

namespace Tests\Feature\Api\V1\Search;

use App\Models\AiSearchIntent;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class Ai2c1StorefrontSearchTest extends TestCase
{
    use RefreshDatabase;

    public function test_catalog_listing_uses_the_same_lexical_pipeline_as_ai_search(): void
    {
        $saree = Category::factory()->create(['name' => 'Saree', 'slug' => 'saree', 'is_active' => true]);
        $shirt = Category::factory()->create(['name' => 'Shirt', 'slug' => 'shirt', 'is_active' => true]);
        $aarong = Brand::factory()->create(['name' => 'Aarong', 'slug' => 'aarong', 'is_active' => true]);
        $house = Brand::factory()->create(['name' => 'House Lab', 'slug' => 'house-lab', 'is_active' => true]);

        $published = $this->product($saree, $aarong, 'Pistachio Cotton Saree', 'Green', 2250);
        $this->product($saree, $aarong, 'Hidden Draft Saree', 'Green', 900, 'draft');
        $expensive = $this->product($saree, $house, 'Silk Saree', 'Red', 4500);
        $shirts = [];
        for ($i = 0; $i < 25; $i++) {
            $shirts[] = $this->product($shirt, $house, "Daily Shirt {$i}", 'Black', 400 + ($i * 50));
        }

        $before = AiSearchIntent::query()->count();
        $bangla = $this->getJson('/api/v1/catalog/products?q='.rawurlencode('শাড়ি').'&sort=relevance')->assertOk();
        $this->assertSame($before, AiSearchIntent::query()->count());
        $ids = collect($bangla->json('data'))->pluck('id')->all();
        $this->assertContains($published->id, $ids);
        $this->assertContains($expensive->id, $ids);
        $this->assertNotContains(Product::query()->where('name', 'Hidden Draft Saree')->value('id'), $ids);

        $brand = $this->getJson('/api/v1/catalog/products?q=aarong')->assertOk();
        $this->assertEqualsCanonicalizing([$published->id], collect($brand->json('data'))->pluck('id')->all());

        $green = $this->getJson('/api/v1/catalog/products?q='.rawurlencode('green saree'))->assertOk();
        $this->assertContains($published->id, collect($green->json('data'))->pluck('id')->all());
        $this->assertNotContains($expensive->id, collect($green->json('data'))->pluck('id')->all());

        $budget = $this->getJson('/api/v1/catalog/products?q='.rawurlencode('under 1000').'&per_page=50')->assertOk();
        $budgetIds = collect($budget->json('data'))->pluck('id')->all();
        $this->assertNotContains($published->id, $budgetIds);
        $this->assertNotContains($expensive->id, $budgetIds);
        $this->assertGreaterThan(0, count($budgetIds));
        foreach ($budget->json('data') as $card) {
            $this->assertLessThanOrEqual(100000, $card['price']['amount_minor']);
        }

        $this->getJson('/api/v1/catalog/products?q=unknown-zz')->assertOk()->assertJsonCount(0, 'data');

        $page1 = $this->getJson('/api/v1/catalog/products?q=shirt&per_page=10&page=1&sort=price_asc')->assertOk();
        $page2 = $this->getJson('/api/v1/catalog/products?q=shirt&per_page=10&page=2&sort=price_asc')->assertOk();
        $this->assertSame(25, $page1->json('meta.total'));
        $this->assertSame(3, $page1->json('meta.last_page'));
        $first = collect($page1->json('data'))->pluck('id')->all();
        $second = collect($page2->json('data'))->pluck('id')->all();
        $this->assertCount(10, $first);
        $this->assertCount(10, $second);
        $this->assertSame([], array_values(array_intersect($first, $second)));
        $this->assertSame($shirts[0]->id, $first[0]);

        $ai = $this->getJson('/api/v1/ai/search?q='.rawurlencode('শাড়ি'))->assertOk();
        $ai->assertJsonPath('data.semantic_available', false);
        $this->assertContains((string) $published->slug, collect($ai->json('data.products'))->pluck('slug')->all());

        $catalog = collect(Route::getRoutes())->first(fn ($route) => $route->uri() === 'api/v1/catalog/products');
        $this->assertNotNull($catalog);
        $this->assertNotContains('throttle:ai', $catalog->gatherMiddleware());

        $samples = [];
        for ($i = 0; $i < 20; $i++) {
            $started = microtime(true);
            $this->getJson('/api/v1/catalog/products?q=shirt&per_page=10&sort=relevance')->assertOk();
            $samples[] = (microtime(true) - $started) * 1000;
        }
        sort($samples);
        fwrite(STDERR, sprintf(
            "AI2C1_PERF dataset=%d p50=%.2f p95=%.2f errors=0 candidate_cap=%d\n",
            Product::query()->count(),
            $samples[9],
            $samples[18],
            (int) config('shopmind.ai.search.catalog_candidate_limit'),
        ));
    }

    private function product(Category $category, Brand $brand, string $name, string $color, int $major, string $status = 'published'): Product
    {
        $product = Product::factory()->create([
            'name' => $name,
            'slug' => str($name.'-'.uniqid())->slug(),
            'status' => $status,
            'published_at' => $status === 'published' ? now()->subMinute() : null,
            'category_id' => $category->id,
            'brand_id' => $brand->id,
            'default_price_amount_minor' => Money::toMinor($major),
            'summary' => $name,
            'description' => $name,
        ]);
        ProductVariant::factory()->create([
            'product_id' => $product->id,
            'name' => $color,
            'sku' => 'SKU-'.uniqid(),
            'price_amount_minor' => Money::toMinor($major),
            'status' => 'active',
            'is_default' => true,
        ]);

        return $product;
    }
}
