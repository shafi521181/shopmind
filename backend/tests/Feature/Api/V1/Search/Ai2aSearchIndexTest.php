<?php

namespace Tests\Feature\Api\V1\Search;

use App\Jobs\IndexProductSearchDocument;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductSearchDocument;
use App\Models\ProductVariant;
use App\Services\Ai\Search\SqlCatalogSearchIndex;
use App\Services\Search\ProductSearchIndexer;
use App\Services\Search\SearchTextNormalizer;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class Ai2aSearchIndexTest extends TestCase
{
    use RefreshDatabase;

    public function test_normalizer_folds_case_bangla_digits_and_currency(): void
    {
        $normalizer = app(SearchTextNormalizer::class);

        $this->assertSame('saree', $normalizer->normalize('  Saree  '));
        $this->assertStringContainsString('5000', $normalizer->normalize('৫০০০ টাকা'));
        $this->assertStringContainsString('5000', $normalizer->normalize('৳5000'));
        $this->assertStringContainsString('taka', $normalizer->normalize('5000 taka'));
        $this->assertEqualsCanonicalizing(
            $normalizer->tokens('৳5000'),
            $normalizer->tokens('5000 taka'),
        );
        $this->assertContains('12.8v', $normalizer->tokens('12.8V 100Ah battery'));
        $this->assertContains('128gb', $normalizer->tokens('128GB black phone'));
        $this->assertLessThanOrEqual(12, count($normalizer->tokens(str_repeat('saree ', 40))));
    }

    public function test_published_product_is_indexed_and_draft_archived_are_excluded(): void
    {
        $published = $this->product('Cotton Saree', 'published');
        $draft = $this->product('Hidden Draft Saree', 'draft');
        $archived = $this->product('Old Archived Saree', 'archived');

        $this->assertNotNull(ProductSearchDocument::query()->where('product_id', $published->id)->first());
        $this->assertNull(ProductSearchDocument::query()->where('product_id', $draft->id)->first());
        $this->assertNull(ProductSearchDocument::query()->where('product_id', $archived->id)->first());
        $this->assertStringNotContainsString('424242', (string) ProductSearchDocument::query()->where('product_id', $published->id)->value('searchable_text'));
    }

    public function test_catalog_edits_refresh_or_remove_the_document(): void
    {
        $product = $this->product('Cotton Saree', 'published');
        $product->update(['name' => 'Printed Cotton Saree']);
        $this->assertStringContainsString('printed cotton saree', $this->text($product));

        $product->update(['description' => 'Handloom border detail']);
        $this->assertStringContainsString('handloom', $this->text($product));

        $product->brand->update(['name' => 'Aarong House']);
        $this->assertStringContainsString('aarong house', $this->text($product->fresh()));

        $product->category->update(['name' => 'Jamdani Saree']);
        $this->assertStringContainsString('jamdani', $this->text($product->fresh()));

        $variant = $product->variants()->first();
        $variant->update(['name' => 'Emerald']);
        $this->assertStringContainsString('emerald', $this->text($product->fresh()));

        $product->update(['status' => 'draft', 'published_at' => null]);
        $this->assertNull(ProductSearchDocument::query()->where('product_id', $product->id)->first());
    }

    public function test_delete_restore_and_duplicate_sync_stay_single_row(): void
    {
        $product = $this->product('Cotton Saree', 'published');
        $indexer = app(ProductSearchIndexer::class);
        $indexer->sync($product->fresh());
        $indexer->sync($product->fresh());
        $this->assertSame(1, ProductSearchDocument::query()->where('product_id', $product->id)->count());

        $product->delete();
        $this->assertNull(ProductSearchDocument::query()->where('product_id', $product->id)->first());
        $product->restore();
        $this->assertNotNull(ProductSearchDocument::query()->where('product_id', $product->id)->first());
    }

    public function test_rebuild_is_idempotent_and_dry_run_does_not_write(): void
    {
        $product = $this->product('Cotton Saree', 'published');
        $before = ProductSearchDocument::query()->where('product_id', $product->id)->first();
        $indexer = app(ProductSearchIndexer::class);

        $dry = $indexer->rebuild($product->id, 50, true, false);
        $this->assertSame(1, $dry['indexed']);
        $this->assertSame($before->content_hash, ProductSearchDocument::query()->where('product_id', $product->id)->value('content_hash'));

        $first = $indexer->rebuild();
        $version = ProductSearchDocument::query()->where('product_id', $product->id)->value('document_version');
        $second = $indexer->rebuild();
        $this->assertSame(0, count($first['failed']));
        $this->assertGreaterThan(0, $second['unchanged']);
        $this->assertSame($version, ProductSearchDocument::query()->where('product_id', $product->id)->value('document_version'));
    }

    public function test_stale_document_cannot_return_an_unpublished_product(): void
    {
        $product = $this->product('Secret Cotton', 'published');
        Product::withoutEvents(function () use ($product) {
            $product->forceFill(['status' => 'draft', 'published_at' => null])->save();
        });
        $this->assertNotNull(ProductSearchDocument::query()->where('product_id', $product->id)->first());

        $hits = app(SqlCatalogSearchIndex::class)->search(['q' => 'secret cotton', 'limit' => 8]);
        $this->assertNotContains($product->id, array_column($hits, 'product_id'));

        $response = $this->getJson('/api/v1/ai/search?q='.urlencode("secret' OR 1=1 --"));
        $response->assertOk();
        $this->assertNotContains($product->id, collect($response->json('data.products'))->pluck('id')->all());
    }

    public function test_out_of_order_job_does_not_replace_a_newer_document(): void
    {
        $product = $this->product('Older Cotton', 'published');
        $product->timestamps = false;
        $product->forceFill(['name' => 'Newer Cotton', 'updated_at' => now()])->save();
        $this->assertStringContainsString('newer cotton', $this->text($product));

        $result = app(ProductSearchIndexer::class)->sync($product->fresh(), now()->subHour());
        $this->assertSame('stale_job_skipped', $result);
        $this->assertStringContainsString('newer cotton', $this->text($product));

        $job = new IndexProductSearchDocument($product->id, now()->subHour()->toIso8601String());
        $job->handle(app(ProductSearchIndexer::class));
        $job->handle(app(ProductSearchIndexer::class));
        $this->assertSame(1, ProductSearchDocument::query()->where('product_id', $product->id)->count());
    }

    public function test_public_search_bounds_results_and_hides_unpublished_products(): void
    {
        $visible = $this->product('Visible Cotton Saree', 'published');
        $draft = $this->product('Visible Cotton Draft', 'draft');
        for ($i = 0; $i < 10; $i++) {
            $this->product('Visible Cotton Extra '.$i, 'published');
        }

        $response = $this->getJson('/api/v1/ai/search?q=visible%20cotton');
        $response->assertOk();
        $ids = collect($response->json('data.products'))->pluck('id')->all();
        $this->assertNotContains($draft->id, $ids);
        $this->assertContains($visible->id, $this->idsFor($visible->name));
        $this->assertLessThanOrEqual(8, count($ids));
        $this->assertArrayNotHasKey('searchable_text', $response->json('data.products.0'));
        $this->assertFalse($response->json('data.live_model_called') ?? false);

        $this->getJson('/api/v1/ai/search?q='.urlencode(str_repeat('saree ', 120)))->assertStatus(422);
    }

    public function test_quality_queries_and_unsupported_semantic_match(): void
    {
        Http::preventStrayRequests();
        $category = Category::factory()->create(['name' => 'Saree', 'slug' => 'saree', 'is_active' => true]);
        $brand = Brand::factory()->create(['name' => 'Aarong', 'slug' => 'aarong', 'is_active' => true]);
        $saree = $this->product('Pistachio Cotton Saree', 'published', $category, $brand, 2250, 'Green');
        $expensive = $this->product('Silk Saree', 'published', $category, $brand, 4000, 'Red');
        $battery = $this->product('12.8V 100Ah Solar Battery', 'published');
        $phone = $this->product('128GB Black Phone', 'published', null, null, 1500, 'Black');
        $this->product('Cotton Shirt', 'published');

        $this->assertContains($saree->id, $this->idsFor('saree'));
        $this->assertContains($saree->id, $this->idsFor('cotton saree'));
        $this->assertContains($saree->id, $this->idsFor('Aarong saree'));
        $this->assertContains($saree->id, $this->idsFor('green saree'));
        $this->assertNotContains($expensive->id, $this->idsFor('green saree'));

        $budget = $this->idsFor('saree under 2500 taka');
        $this->assertContains($saree->id, $budget);
        $this->assertNotContains($expensive->id, $budget);

        $bangla = $this->idsFor('২৫০০ টাকার মধ্যে শাড়ি');
        $this->assertContains($saree->id, $bangla);
        $this->assertNotContains($expensive->id, $bangla);

        $this->assertContains($battery->id, $this->idsFor('12.8V 100Ah battery'));
        $this->assertContains($phone->id, $this->idsFor('128GB black phone'));
        $this->assertSame([], $this->idsFor('comfortable cotton clothing'));
        $this->assertSame([], $this->idsFor('zzzz-not-a-product'));
    }

    public function test_failed_index_job_can_be_retried(): void
    {
        $product = $this->product('Retry Cotton', 'published');
        app(ProductSearchIndexer::class)->remove($product->id);
        $this->assertNull(ProductSearchDocument::query()->where('product_id', $product->id)->first());

        $job = new IndexProductSearchDocument($product->id, $product->updated_at?->toIso8601String());
        $job->handle(app(ProductSearchIndexer::class));
        $this->assertNotNull(ProductSearchDocument::query()->where('product_id', $product->id)->first());
        $job->handle(app(ProductSearchIndexer::class));
        $this->assertSame(1, ProductSearchDocument::query()->where('product_id', $product->id)->count());
    }

    public function test_search_candidates_are_bounded_on_a_populated_catalog(): void
    {
        for ($i = 0; $i < 40; $i++) {
            $this->product('Bench Cotton '.$i, 'published');
        }

        $samples = [];
        $queries = 0;
        for ($i = 0; $i < 11; $i++) {
            DB::flushQueryLog();
            DB::enableQueryLog();
            $started = microtime(true);
            app(SqlCatalogSearchIndex::class)->search(['q' => 'bench cotton', 'limit' => 8]);
            $samples[] = (microtime(true) - $started) * 1000;
            $queries = count(DB::getQueryLog());
        }
        sort($samples);
        $p50 = $samples[5];
        $p95 = $samples[10];
        $plan = DB::select('explain query plan select product_id from product_search_documents where searchable_text like ?', ['%bench%']);

        $this->assertLessThan(2000, $p95);
        $this->assertGreaterThan(0, $queries);
        $this->assertNotSame([], $plan);
        fwrite(STDERR, sprintf("AI2A_PERF dataset=40 p50=%.2f p95=%.2f queries=%d errors=0\n", $p50, $p95, $queries));
    }

    private function idsFor(string $query): array
    {
        $response = $this->getJson('/api/v1/ai/search?q='.urlencode($query));
        $response->assertOk();

        return collect($response->json('data.products'))->pluck('id')->map(fn ($id) => (int) $id)->all();
    }

    private function text(Product $product): string
    {
        return (string) ProductSearchDocument::query()->where('product_id', $product->id)->value('searchable_text');
    }

    private function product(
        string $name,
        string $status,
        ?Category $category = null,
        ?Brand $brand = null,
        int $priceMajor = 1500,
        string $variantName = 'Default',
    ): Product {
        $suffix = uniqid();
        $category ??= Category::factory()->create(['name' => 'Apparel '.$suffix, 'slug' => 'apparel-'.$suffix, 'is_active' => true]);
        $brand ??= Brand::factory()->create(['name' => 'House '.$suffix, 'slug' => 'house-'.$suffix, 'is_active' => true]);
        $product = Product::factory()->create([
            'name' => $name,
            'slug' => str($name)->slug().'-'.$suffix,
            'status' => $status,
            'published_at' => $status === 'published' ? now()->subMinute() : null,
            'category_id' => $category->id,
            'brand_id' => $brand->id,
            'default_price_amount_minor' => Money::toMinor($priceMajor),
            'summary' => $name,
            'description' => $name,
        ]);
        ProductVariant::factory()->create([
            'product_id' => $product->id,
            'name' => $variantName,
            'sku' => 'SKU-'.$suffix,
            'price_amount_minor' => Money::toMinor($priceMajor),
            'cost_amount_minor' => 424242,
            'status' => 'active',
            'is_default' => true,
        ]);

        return $product->fresh();
    }
}
