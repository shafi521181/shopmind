<?php

namespace Tests\Feature\Api\V1\Search;

use App\Jobs\IndexProductEmbedding;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductEmbedding;
use App\Models\ProductVariant;
use App\Services\Ai\Search\CatalogSearchManager;
use App\Services\Ai\Search\SqlCatalogSearchIndex;
use App\Services\Search\DisabledSemanticRetrieval;
use App\Services\Search\Embeddings\EmbeddingProviderManager;
use App\Services\Search\Embeddings\LocalDeterministicEmbeddingProvider;
use App\Services\Search\Embeddings\OpenAiEmbeddingProvider;
use App\Services\Search\ProductSearchIndexer;
use App\Services\Search\SemanticCandidateRetriever;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AiSem1SemanticSearchTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'shopmind.ai.live_calls_authorized' => false,
            'shopmind.ai.search.semantic_enabled' => true,
            'shopmind.ai.search.embedding_provider' => 'local',
            'shopmind.ai.search.embedding_dimensions' => 64,
            'shopmind.ai.meilisearch.enabled' => false,
        ]);
        Http::fake();
    }

    public function test_local_provider_is_deterministic_and_openai_refuses(): void
    {
        $local = app(LocalDeterministicEmbeddingProvider::class);
        $a = $local->embed('comfortable couch sofa');
        $b = $local->embed('comfortable couch sofa');
        $this->assertSame($a, $b);
        $this->assertCount(64, $a);

        $openai = app(OpenAiEmbeddingProvider::class);
        $this->assertFalse($openai->available());
        $this->expectException(\App\Exceptions\DomainException::class);
        $openai->embed('anything');
    }

    public function test_synonym_intent_ranks_via_real_cosine_vectors(): void
    {
        $furniture = Category::factory()->create(['name' => 'Furniture', 'slug' => 'furniture-sem1', 'is_active' => true]);
        $tech = Category::factory()->create(['name' => 'Tech', 'slug' => 'tech-sem1', 'is_active' => true]);
        $brand = Brand::factory()->create(['name' => 'SEM1 Brand', 'slug' => 'sem1-brand', 'is_active' => true]);

        $sofa = $this->product('Modern Fabric Sofa Set', $furniture, $brand, 45000, 'Living room seating');
        $laptop = $this->product('Ultrabook Pro 14', $tech, $brand, 95000, 'Portable computer workstation');
        $headphones = $this->product('Studio Headphones', $tech, $brand, 8000, 'Over ear audio headset');

        $this->embedAll([$sofa, $laptop, $headphones]);

        $semantic = app(SemanticCandidateRetriever::class);
        $this->assertTrue($semantic->available());
        $hits = $semantic->search('comfortable couch for living room', 10);
        $this->assertNotSame([], $hits);
        $this->assertSame($sofa->id, $hits[0]['product_id']);
        $this->assertGreaterThan($hits[1]['score'] ?? 0, $hits[0]['score']);

        $phoneHits = $semantic->search('mobile smartphone device', 5);
        // No phone product — laptop/headphones may match weakly; scores still cosine vectors.
        foreach ($phoneHits as $hit) {
            $this->assertIsFloat($hit['score']);
            $this->assertArrayHasKey('product_id', $hit);
        }
    }

    public function test_hybrid_preserves_price_filter_and_excludes_drafts(): void
    {
        $category = Category::factory()->create(['name' => 'Seating', 'slug' => 'seating-sem1', 'is_active' => true]);
        $brand = Brand::factory()->create(['name' => 'SeatCo', 'slug' => 'seatco-sem1', 'is_active' => true]);

        $cheapSofa = $this->product('Budget Sofa Couch', $category, $brand, 12000, 'Affordable living room couch');
        $priceySofa = $this->product('Luxury Sofa Couch', $category, $brand, 90000, 'Premium living room couch');
        $draft = $this->product('Secret Draft Couch', $category, $brand, 15000, 'Hidden couch', 'draft');

        $this->embedAll([$cheapSofa, $priceySofa]);
        // Force-stale draft vector must still be filtered by published listing.
        app(SemanticCandidateRetriever::class)->syncProduct($draft->fresh());
        ProductEmbedding::query()->updateOrCreate(
            ['product_id' => $draft->id],
            [
                'provider' => 'local',
                'model' => 'hash-bag-v1',
                'dimensions' => 64,
                'content_hash' => 'forced-draft',
                'vector' => app(LocalDeterministicEmbeddingProvider::class)->embed('couch sofa living'),
                'embedded_at' => now(),
            ],
        );

        $index = app(SqlCatalogSearchIndex::class);
        $hits = $index->search([
            'q' => 'comfortable couch seating',
            'max_price' => Money::toMinor(20000),
            'limit' => 10,
        ]);
        $ids = array_column($hits, 'product_id');
        $this->assertContains($cheapSofa->id, $ids);
        $this->assertNotContains($priceySofa->id, $ids);
        $this->assertNotContains($draft->id, $ids);
        $this->assertSame('hybrid_lexical_vector', $index->lastRetrievalMode);
    }

    public function test_lexical_fallback_when_semantic_disabled_or_empty(): void
    {
        $category = Category::factory()->create(['name' => 'Apparel', 'slug' => 'apparel-sem1', 'is_active' => true]);
        $brand = Brand::factory()->create(['name' => 'Cloth', 'slug' => 'cloth-sem1', 'is_active' => true]);
        $saree = $this->product('Green Cotton Saree', $category, $brand, 4500, 'Traditional wear');

        config(['shopmind.ai.search.semantic_enabled' => false]);
        $this->assertFalse(app(DisabledSemanticRetrieval::class)->available());
        $this->assertSame([], app(DisabledSemanticRetrieval::class)->search('saree'));

        $manager = app(CatalogSearchManager::class);
        $result = $manager->search(['q' => 'saree', 'limit' => 5]);
        $this->assertFalse($result['semantic_available']);
        $this->assertContains($saree->id, array_column($result['hits'], 'product_id'));
        $this->assertNotSame('hybrid_lexical_vector', $result['retrieval_mode']);

        config(['shopmind.ai.search.semantic_enabled' => true]);
        ProductEmbedding::query()->delete();
        $this->assertFalse(app(SemanticCandidateRetriever::class)->available());
        $empty = $manager->search(['q' => 'saree', 'limit' => 5]);
        $this->assertFalse($empty['semantic_available']);
        $this->assertContains($saree->id, array_column($empty['hits'], 'product_id'));
    }

    public function test_embedding_job_indexes_and_api_exposes_flags(): void
    {
        $category = Category::factory()->create(['name' => 'Audio', 'slug' => 'audio-sem1', 'is_active' => true]);
        $brand = Brand::factory()->create(['name' => 'Sound', 'slug' => 'sound-sem1', 'is_active' => true]);
        $product = $this->product('Wireless Earphones', $category, $brand, 2500, 'Bluetooth earbuds headphones');

        $job = new IndexProductEmbedding($product->id);
        $job->handle(app(SemanticCandidateRetriever::class));
        $this->assertNotNull(ProductEmbedding::query()->where('product_id', $product->id)->first());

        $again = app(SemanticCandidateRetriever::class)->syncProduct($product->fresh());
        $this->assertSame('unchanged', $again);

        $response = $this->getJson('/api/v1/ai/search?q='.urlencode('earbuds headset'));
        $response->assertOk();
        $response->assertJsonPath('data.semantic_available', true);
        $response->assertJsonPath('data.retrieval_mode', 'hybrid_lexical_vector');
        $this->assertContains($product->id, collect($response->json('data.products'))->pluck('id')->all());
        Http::assertNothingSent();
    }

    public function test_openai_driver_config_keeps_semantic_unavailable(): void
    {
        config(['shopmind.ai.search.embedding_provider' => 'openai']);
        $this->assertFalse(app(EmbeddingProviderManager::class)->driver()->available());
        $this->assertFalse(app(SemanticCandidateRetriever::class)->available());
        Http::assertNothingSent();
    }

    public function test_unpublish_removes_embedding_via_indexer(): void
    {
        $category = Category::factory()->create(['name' => 'Bags', 'slug' => 'bags-sem1', 'is_active' => true]);
        $brand = Brand::factory()->create(['name' => 'BagCo', 'slug' => 'bagco-sem1', 'is_active' => true]);
        $product = $this->product('Travel Backpack', $category, $brand, 3200, 'Carry luggage bag');
        app(SemanticCandidateRetriever::class)->syncProduct($product->fresh());
        $this->assertNotNull(ProductEmbedding::query()->where('product_id', $product->id)->first());

        $product->update(['status' => 'draft', 'published_at' => null]);
        app(ProductSearchIndexer::class)->sync($product->fresh());
        $this->assertNull(ProductEmbedding::query()->where('product_id', $product->id)->first());
    }

    /**
     * @param  list<Product>  $products
     */
    private function embedAll(array $products): void
    {
        $semantic = app(SemanticCandidateRetriever::class);
        foreach ($products as $product) {
            $result = $semantic->syncProduct($product->fresh());
            $this->assertContains($result, ['embedded', 'unchanged']);
        }
    }

    private function product(
        string $name,
        Category $category,
        Brand $brand,
        int $priceMajor,
        string $description,
        string $status = 'published',
    ): Product {
        $suffix = uniqid();
        $product = Product::factory()->create([
            'name' => $name,
            'slug' => str($name)->slug().'-'.$suffix,
            'status' => $status,
            'published_at' => $status === 'published' ? now()->subMinute() : null,
            'category_id' => $category->id,
            'brand_id' => $brand->id,
            'default_price_amount_minor' => Money::toMinor($priceMajor),
            'summary' => $description,
            'description' => $description,
            'search_visibility' => true,
        ]);
        ProductVariant::factory()->create([
            'product_id' => $product->id,
            'name' => 'Default',
            'sku' => 'SEM1-'.$suffix,
            'price_amount_minor' => Money::toMinor($priceMajor),
            'status' => 'active',
            'is_default' => true,
        ]);

        return $product->fresh();
    }
}
