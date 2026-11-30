<?php

namespace Tests\Feature\Api\V1\Search;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class Ai2c2SearchSuggestionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        RateLimiter::clear('127.0.0.1');
    }

    public function test_suggestions_are_grounded_in_the_published_catalog(): void
    {
        $saree = Category::factory()->create(['name' => 'Saree', 'slug' => 'saree', 'is_active' => true]);
        $shirt = Category::factory()->create(['name' => 'Shirt', 'slug' => 'shirt', 'is_active' => true]);
        $aarong = Brand::factory()->create(['name' => 'Aarong', 'slug' => 'aarong', 'is_active' => true]);
        $house = Brand::factory()->create(['name' => 'House Lab', 'slug' => 'house-lab', 'is_active' => true]);
        $hiddenBrand = Brand::factory()->create(['name' => 'Aardvark Drafts', 'slug' => 'aardvark', 'is_active' => true]);

        $published = $this->product($saree, $aarong, 'Pistachio Cotton Saree', 'Green', 2250);
        $draft = $this->product($saree, $aarong, 'Hidden Draft Saree', 'Green', 900, 'draft');
        $this->product($saree, $hiddenBrand, 'Unpublished Aardvark Saree', 'Red', 1000, 'draft');
        for ($i = 0; $i < 6; $i++) {
            $this->product($shirt, $house, "Daily Shirt {$i}", 'Black', 400 + ($i * 50));
        }

        $this->getJson('/api/v1/catalog/search/suggestions')
            ->assertOk()
            ->assertJsonPath('data.groups.products', [])
            ->assertJsonPath('data.groups.brands', [])
            ->assertJsonPath('data.groups.queries', []);

        $bangla = $this->getJson('/api/v1/catalog/search/suggestions?q='.rawurlencode('শাড়ি'))->assertOk();
        $productIds = collect($bangla->json('data.groups.products'))->pluck('id')->all();
        $this->assertContains($published->id, $productIds);
        $this->assertNotContains($draft->id, $productIds);
        $this->assertArrayNotHasKey('score', $bangla->json('data.groups.products.0'));
        $this->assertSame('/products/'.$published->slug, collect($bangla->json('data.groups.products'))->firstWhere('id', $published->id)['url']);

        $prefix = $this->getJson('/api/v1/catalog/search/suggestions?q=sare')->assertOk();
        $this->assertContains('saree', collect($prefix->json('data.groups.queries'))->pluck('q')->all());
        $this->assertSame('/search?q=saree', collect($prefix->json('data.groups.queries'))->firstWhere('q', 'saree')['url']);

        $banglish = $this->getJson('/api/v1/catalog/search/suggestions?q=sari')->assertOk();
        $this->assertContains($published->id, collect($banglish->json('data.groups.products'))->pluck('id')->all());

        $typo = $this->getJson('/api/v1/catalog/search/suggestions?q=sarey')->assertOk();
        $this->assertContains($published->id, collect($typo->json('data.groups.products'))->pluck('id')->all());

        $brand = $this->getJson('/api/v1/catalog/search/suggestions?q=aar')->assertOk();
        $this->assertEqualsCanonicalizing(['aarong'], collect($brand->json('data.groups.brands'))->pluck('slug')->all());
        $this->assertSame('/brands/aarong', $brand->json('data.groups.brands.0.url'));

        $category = $this->getJson('/api/v1/catalog/search/suggestions?q=sar')->assertOk();
        $this->assertContains('saree', collect($category->json('data.groups.categories'))->pluck('slug')->all());
        $this->assertSame('/categories/saree', collect($category->json('data.groups.categories'))->firstWhere('slug', 'saree')['url']);

        $shirts = $this->getJson('/api/v1/catalog/search/suggestions?q=shirt')->assertOk();
        $this->assertLessThanOrEqual(5, count($shirts->json('data.groups.products')));
        $this->assertSame(
            collect($shirts->json('data.groups.products'))->pluck('id')->unique()->count(),
            count($shirts->json('data.groups.products')),
        );

        $this->getJson('/api/v1/catalog/search/suggestions?q='.rawurlencode("' OR 1=1 --"))->assertOk();
        $this->getJson('/api/v1/catalog/search/suggestions?q='.str_repeat('a', 81))
            ->assertStatus(422);

        $route = collect(Route::getRoutes())->first(fn ($item) => $item->uri() === 'api/v1/catalog/search/suggestions');
        $this->assertNotNull($route);
        $this->assertContains('throttle:catalog-suggest', $route->gatherMiddleware());

        $this->getJson('/api/v1/ai/search?q='.rawurlencode('শাড়ি'))
            ->assertOk()
            ->assertJsonPath('data.semantic_available', false);

        DB::flushQueryLog();
        DB::enableQueryLog();
        $this->getJson('/api/v1/catalog/search/suggestions?q=shirt')->assertOk();
        $queryCount = count(DB::getQueryLog());
        DB::disableQueryLog();

        $samples = [];
        for ($i = 0; $i < 20; $i++) {
            $started = microtime(true);
            $this->getJson('/api/v1/catalog/search/suggestions?q=shirt')->assertOk();
            $samples[] = (microtime(true) - $started) * 1000;
        }
        sort($samples);
        fwrite(STDERR, sprintf(
            "AI2C2_PERF dataset=%d p50=%.2f p95=%.2f errors=0 queries=%d\n",
            Product::query()->count(),
            $samples[9],
            $samples[18],
            $queryCount,
        ));
    }

    public function test_suggestion_endpoint_rate_limits_bursts(): void
    {
        for ($i = 0; $i < 120; $i++) {
            $this->getJson('/api/v1/catalog/search/suggestions?q=')->assertOk();
        }

        $this->getJson('/api/v1/catalog/search/suggestions?q=')->assertStatus(429);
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
            'compare_at_amount_minor' => Money::toMinor($major + 250),
            'status' => 'active',
            'is_default' => true,
        ]);

        return $product;
    }
}
