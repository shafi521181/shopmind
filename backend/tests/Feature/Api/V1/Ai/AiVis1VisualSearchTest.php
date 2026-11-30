<?php

namespace Tests\Feature\Api\V1\Ai;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductImageFeature;
use App\Models\ProductMedia;
use App\Models\ProductVariant;
use App\Services\Search\Visual\LocalDeterministicImageFeatureExtractor;
use App\Services\Search\Visual\NeuralImageFeatureExtractor;
use App\Services\Search\Visual\VisualSearchService;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AiVis1VisualSearchTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
        config([
            'shopmind.ai.live_calls_authorized' => false,
            'shopmind.ai.visual_search.enabled' => true,
            'shopmind.ai.visual_search.provider' => 'local',
            'shopmind.ai.visual_search.min_score' => 0.01,
        ]);
        Http::fake();
    }

    public function test_local_extractor_is_deterministic_and_neural_refuses(): void
    {
        $path = $this->writePng('solid-red.png', 80, 40, 40);
        $extractor = app(LocalDeterministicImageFeatureExtractor::class);
        $a = $extractor->extractFromPath($path);
        $b = $extractor->extractFromPath($path);
        $this->assertSame($a, $b);
        $this->assertCount($extractor->dimensions(), $a);

        $neural = app(NeuralImageFeatureExtractor::class);
        $this->assertFalse($neural->available());
        $this->expectException(\App\Exceptions\DomainException::class);
        $neural->extractFromPath($path);
    }

    public function test_similarity_ranks_matching_color_and_excludes_draft(): void
    {
        $red = $this->productWithImage('Red Chair', 'published', 200, 40, 40);
        $blue = $this->productWithImage('Blue Desk', 'published', 40, 40, 200);
        $draft = $this->productWithImage('Hidden Red', 'draft', 210, 45, 45);

        $visual = app(VisualSearchService::class);
        $this->assertSame('indexed', $visual->syncProduct($red->fresh()));
        $this->assertSame('indexed', $visual->syncProduct($blue->fresh()));
        $this->assertSame('removed', $visual->syncProduct($draft->fresh()));

        $query = $this->uploadedPng('query-red.png', 195, 42, 42);
        $payload = $visual->searchUpload($query, ['limit' => 8]);

        $this->assertFalse($payload['live_ai_called']);
        $this->assertSame('UNVERIFIED', $payload['neural_quality']);
        $this->assertFalse($payload['query']['retained']);
        $ids = array_column($payload['products'], 'id');
        $this->assertContains($red->id, $ids);
        $this->assertNotContains($draft->id, $ids);
        $this->assertSame($red->id, $payload['products'][0]['id']);
        Http::assertNothingSent();
    }

    public function test_rejects_invalid_and_oversized_uploads(): void
    {
        $this->productWithImage('Anchor', 'published', 100, 100, 100);
        app(VisualSearchService::class)->syncProduct(Product::query()->first());

        $txt = UploadedFile::fake()->create('notes.txt', 10, 'text/plain');
        $this->post('/api/v1/ai/visual-search', ['image' => $txt], [
            'Accept' => 'application/json',
        ])->assertStatus(422);

        $tiny = $this->uploadedPng('tiny.png', 10, 10, 10, 16, 16);
        $this->post('/api/v1/ai/visual-search', ['image' => $tiny], [
            'Accept' => 'application/json',
        ])->assertStatus(422)->assertJsonPath('code', 'image_too_small');
    }

    public function test_public_api_returns_status_and_ranked_results(): void
    {
        $product = $this->productWithImage('Studio Lamp', 'published', 180, 160, 40);
        app(VisualSearchService::class)->syncProduct($product->fresh());
        $this->assertGreaterThan(0, ProductImageFeature::query()->count());

        $this->getJson('/api/v1/ai/visual-search/status')
            ->assertOk()
            ->assertJsonPath('data.retains_uploads', false)
            ->assertJsonPath('data.neural_quality', 'UNVERIFIED')
            ->assertJsonPath('data.visual_available', true);

        $response = $this->post('/api/v1/ai/visual-search', [
            'image' => $this->uploadedPng('lamp-query.png', 175, 155, 45),
            'limit' => 5,
        ], ['Accept' => 'application/json']);

        $response->assertOk()
            ->assertJsonPath('data.live_ai_called', false)
            ->assertJsonPath('data.query.retained', false);
        $this->assertContains($product->id, collect($response->json('data.products'))->pluck('id')->all());
        Http::assertNothingSent();
    }

    public function test_unpublish_removes_image_features(): void
    {
        $product = $this->productWithImage('Temp Sofa', 'published', 120, 80, 60);
        app(VisualSearchService::class)->syncProduct($product->fresh());
        $this->assertNotNull(ProductImageFeature::query()->where('product_id', $product->id)->first());

        $product->update(['status' => 'draft', 'published_at' => null]);
        $this->assertSame('removed', app(VisualSearchService::class)->syncProduct($product->fresh()));
        $this->assertNull(ProductImageFeature::query()->where('product_id', $product->id)->first());
    }

    private function productWithImage(string $name, string $status, int $r, int $g, int $b): Product
    {
        $suffix = uniqid();
        $category = Category::factory()->create([
            'name' => 'Cat '.$suffix,
            'slug' => 'cat-'.$suffix,
            'is_active' => true,
        ]);
        $brand = Brand::factory()->create([
            'name' => 'Brand '.$suffix,
            'slug' => 'brand-'.$suffix,
            'is_active' => true,
        ]);
        $product = Product::factory()->create([
            'name' => $name,
            'slug' => str($name)->slug().'-'.$suffix,
            'status' => $status,
            'published_at' => $status === 'published' ? now()->subMinute() : null,
            'category_id' => $category->id,
            'brand_id' => $brand->id,
            'default_price_amount_minor' => Money::toMinor(2500),
            'search_visibility' => true,
        ]);
        ProductVariant::factory()->create([
            'product_id' => $product->id,
            'name' => 'Default',
            'sku' => 'VIS-'.$suffix,
            'price_amount_minor' => Money::toMinor(2500),
            'status' => 'active',
            'is_default' => true,
        ]);

        $relative = 'catalog/products/'.$product->id.'/'.$suffix.'.png';
        $absolute = $this->writePng($relative, $r, $g, $b);
        // Storage::fake path mapping: write via Storage put
        Storage::disk('public')->put($relative, file_get_contents($absolute));

        ProductMedia::query()->create([
            'product_id' => $product->id,
            'path' => $relative,
            'original_filename' => $suffix.'.png',
            'mime' => 'image/png',
            'size_bytes' => Storage::disk('public')->size($relative),
            'width' => 64,
            'height' => 64,
            'alt_text' => $name,
            'kind' => 'image',
            'sort_order' => 1,
            'is_primary' => true,
        ]);

        return $product->fresh();
    }

    private function writePng(string $name, int $r, int $g, int $b, int $w = 64, int $h = 64): string
    {
        $img = imagecreatetruecolor($w, $h);
        $color = imagecolorallocate($img, $r, $g, $b);
        imagefilledrectangle($img, 0, 0, $w, $h, $color);
        $path = sys_get_temp_dir().DIRECTORY_SEPARATOR.str_replace(['/', '\\'], '_', $name);
        imagepng($img, $path);
        imagedestroy($img);

        return $path;
    }

    private function uploadedPng(string $name, int $r, int $g, int $b, int $w = 64, int $h = 64): UploadedFile
    {
        $path = $this->writePng($name, $r, $g, $b, $w, $h);

        return new UploadedFile($path, $name, 'image/png', null, true);
    }
}
