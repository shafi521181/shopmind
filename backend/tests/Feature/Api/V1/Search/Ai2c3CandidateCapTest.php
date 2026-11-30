<?php

namespace Tests\Feature\Api\V1\Search;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class Ai2c3CandidateCapTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_search_does_not_claim_matches_beyond_the_candidate_window(): void
    {
        $category = Category::factory()->create(['name' => 'Battery', 'slug' => 'battery', 'is_active' => true]);
        $brand = Brand::factory()->create(['name' => 'House Lab', 'slug' => 'house-lab', 'is_active' => true]);

        $samples = [];
        foreach ([50, 200, 250] as $size) {
            $existing = Product::query()->count();
            for ($i = $existing; $i < $size; $i++) {
                $this->product($category, $brand, "Capstone Cell {$i}", 1000 + $i);
            }

            DB::flushQueryLog();
            DB::enableQueryLog();
            $started = microtime(true);
            $response = $this->getJson('/api/v1/catalog/products?q=capstone&per_page=20&sort=relevance')->assertOk();
            $elapsed = (microtime(true) - $started) * 1000;
            $queries = count(DB::getQueryLog());
            DB::disableQueryLog();

            $total = (int) ($response->json('meta.total') ?? $response->json('meta.pagination.total'));
            $expected = min($size, 200);
            $this->assertSame($expected, $total, "size {$size} reported {$total}; the cap is a retrieval window, not a full-catalog count");
            $this->assertLessThanOrEqual(20, count($response->json('data')));
            $samples[] = sprintf('n=%d total=%d ms=%.2f queries=%d', $size, $total, $elapsed, $queries);
        }

        $suggest = $this->getJson('/api/v1/catalog/search/suggestions?q=capstone')->assertOk();
        $this->assertLessThanOrEqual(5, count($suggest->json('data.groups.products')));
        $this->assertArrayNotHasKey('score', $suggest->json('data.groups.products.0') ?? []);

        fwrite(STDERR, 'AI2C3_CAP '.implode(' | ', $samples)."\n");
    }

    private function product(Category $category, Brand $brand, string $name, int $major): Product
    {
        $product = Product::factory()->create([
            'name' => $name,
            'slug' => str($name.'-'.uniqid())->slug(),
            'status' => 'published',
            'published_at' => now()->subMinute(),
            'category_id' => $category->id,
            'brand_id' => $brand->id,
            'default_price_amount_minor' => Money::toMinor($major),
            'summary' => $name,
            'description' => $name,
        ]);
        ProductVariant::factory()->create([
            'product_id' => $product->id,
            'name' => 'Standard',
            'sku' => 'CAP-'.uniqid(),
            'price_amount_minor' => Money::toMinor($major),
            'status' => 'active',
            'is_default' => true,
        ]);

        return $product;
    }
}
