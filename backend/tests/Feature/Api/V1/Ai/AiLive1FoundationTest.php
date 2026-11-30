<?php

namespace Tests\Feature\Api\V1\Ai;

use App\Enums\StaffRole;
use App\Exceptions\DomainException;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use App\Services\Ai\AiProviderReadinessService;
use App\Services\Ai\Providers\OpenAiHttpClient;
use App\Services\Ai\Providers\OpenAiProvider;
use App\Services\Ai\Reviews\OpenAiReviewSummaryProvider;
use App\Services\Catalog\ProductAiAssistService;
use App\Services\Search\Embeddings\OpenAiEmbeddingProvider;
use Database\Seeders\RbacSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/**
 * AI-LIVE-1 — shared OpenAI client contracts (mocked HTTP only).
 * Live production quality remains UNVERIFIED; AI_LIVE_CALLS_AUTHORIZED defaults false.
 */
class AiLive1FoundationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Http::preventStrayRequests();
        config([
            'shopmind.ai.default_provider' => 'sandbox',
            'shopmind.ai.live_calls_authorized' => false,
            'shopmind.ai.openai.enabled' => true,
            'shopmind.ai.openai.api_key' => 'sk-test-secret-key',
            'shopmind.ai.openai.base_url' => 'https://api.openai.com/v1',
            'shopmind.ai.openai.model' => 'gpt-4o-mini',
            'shopmind.ai.openai.max_retries' => 2,
            'shopmind.ai.openai.retry_backoff_ms' => [0, 0, 0],
            'shopmind.ai.openai.timeout_seconds' => 2,
        ]);
    }

    public function test_readiness_never_claims_live_verified_or_leaks_secrets(): void
    {
        $this->seed(RbacSeeder::class);
        $admin = User::factory()->staff(StaffRole::Admin)->create();
        $this->actingAs($admin);

        $data = $this->getJson('/api/v1/staff/ai/readiness')
            ->assertOk()
            ->json('data');

        $this->assertFalse($data['live_verified_claim']);
        $this->assertSame(AiProviderReadinessService::STATE_CONFIGURED, $data['openai']['readiness']);
        $this->assertFalse($data['openai']['live_verified']);
        $encoded = json_encode($data);
        $this->assertStringNotContainsString('sk-test-secret-key', $encoded);

        $config = $this->getJson('/api/v1/staff/ai/config')->assertOk()->json('data');
        $this->assertSame(AiProviderReadinessService::STATE_CONFIGURED, $config['openai']['readiness']);
        $this->assertArrayHasKey('features', $config['readiness']);
        $this->assertFalse($config['live_verified_claim']);
    }

    public function test_unauthorized_live_mode_blocks_http_even_with_credentials(): void
    {
        Http::fake();
        config(['shopmind.ai.live_calls_authorized' => false]);

        try {
            app(OpenAiHttpClient::class)->chatCompletions([
                'model' => 'gpt-4o-mini',
                'messages' => [['role' => 'user', 'content' => 'hi']],
            ]);
            $this->fail('Expected unauthorized gate');
        } catch (DomainException $e) {
            $this->assertSame('ai_live_calls_not_authorized', $e->errorCode());
        }

        Http::assertNothingSent();
    }

    public function test_mocked_chat_success_rejection_timeout_and_malformed(): void
    {
        config([
            'shopmind.ai.live_calls_authorized' => true,
            'shopmind.ai.openai.max_retries' => 0,
        ]);

        Http::fake([
            'api.openai.com/v1/chat/completions' => Http::sequence()
                ->push([
                    'choices' => [['message' => ['content' => 'Grounded reply.'], 'finish_reason' => 'stop']],
                    'usage' => ['prompt_tokens' => 3, 'completion_tokens' => 2],
                ], 200)
                ->push(['error' => ['message' => 'bad request']], 400)
                ->push(function () {
                    throw new ConnectionException('timed out');
                })
                ->push(['choices' => [], 'usage' => []], 200),
        ]);

        $llm = app(OpenAiProvider::class);
        $ok = $llm->complete([['role' => 'user', 'content' => 'hello']]);
        $this->assertSame('Grounded reply.', $ok['content']);

        try {
            $llm->complete([['role' => 'user', 'content' => 'bad']]);
            $this->fail('Expected validation failure');
        } catch (DomainException $e) {
            $this->assertSame('ai_provider_validation_failed', $e->errorCode());
        }

        try {
            $llm->complete([['role' => 'user', 'content' => 'timeout']]);
            $this->fail('Expected timeout');
        } catch (DomainException $e) {
            $this->assertSame('ai_provider_timeout', $e->errorCode());
            $this->assertStringNotContainsString('sk-test-secret-key', json_encode($e->errors()));
        }

        try {
            $llm->complete([['role' => 'user', 'content' => 'malformed']]);
            $this->fail('Expected malformed');
        } catch (DomainException $e) {
            $this->assertSame('ai_provider_invalid_response', $e->errorCode());
        }
    }

    public function test_embedding_and_review_adapters_use_mocked_http_when_authorized(): void
    {
        config([
            'shopmind.ai.live_calls_authorized' => true,
            'shopmind.ai.search.embedding_dimensions' => 8,
        ]);

        Http::fake([
            'api.openai.com/v1/embeddings' => Http::response([
                'data' => [['embedding' => [0.5, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0]]],
            ], 200),
            'api.openai.com/v1/chat/completions' => Http::response([
                'choices' => [[
                    'message' => [
                        'content' => json_encode([
                            'overall_sentiment' => 'positive',
                            'summary_text' => 'Customers like build quality.',
                            'positives' => ['build quality'],
                            'complaints' => [],
                        ]),
                    ],
                    'finish_reason' => 'stop',
                ]],
                'usage' => ['prompt_tokens' => 10, 'completion_tokens' => 20],
            ], 200),
        ]);

        $vector = app(OpenAiEmbeddingProvider::class)->embed('sofa couch');
        $this->assertCount(8, $vector);
        $this->assertEqualsWithDelta(1.0, sqrt(array_sum(array_map(fn ($v) => $v * $v, $vector))), 0.0001);

        $summary = app(OpenAiReviewSummaryProvider::class)->summarize(9, [
            ['id' => 1, 'rating' => 5, 'title' => 'Great', 'body' => 'Solid build quality'],
            ['id' => 2, 'rating' => 4, 'title' => 'Good', 'body' => 'Nice build'],
            ['id' => 3, 'rating' => 5, 'title' => 'Love', 'body' => 'Quality materials'],
        ]);
        $this->assertSame('positive', $summary['overall_sentiment']);
        $this->assertStringContainsString('build', strtolower($summary['summary_text']));
        $this->assertSame(3, $summary['source_review_count']);
    }

    public function test_product_description_live_draft_stays_pending_review(): void
    {
        config([
            'shopmind.ai.default_provider' => 'openai',
            'shopmind.ai.live_calls_authorized' => true,
        ]);
        Http::fake([
            'api.openai.com/v1/chat/completions' => Http::response([
                'choices' => [[
                    'message' => [
                        'content' => json_encode([
                            'description' => 'A linen shirt drafted for merchant review.',
                            'summary' => 'Linen shirt draft',
                        ]),
                    ],
                    'finish_reason' => 'stop',
                ]],
                'usage' => ['prompt_tokens' => 5, 'completion_tokens' => 8],
            ], 200),
        ]);

        $category = Category::factory()->create(['is_active' => true]);
        $brand = Brand::factory()->create(['is_active' => true]);
        $product = Product::factory()->create([
            'name' => 'Linen Shirt',
            'status' => 'draft',
            'category_id' => $category->id,
            'brand_id' => $brand->id,
            'summary' => 'Soft linen.',
        ]);

        $result = app(ProductAiAssistService::class)->suggest($product, 'description');
        $product->refresh();

        $this->assertTrue($result['model_called']);
        $this->assertSame('openai', $result['provider']);
        $this->assertSame('pending_review', $product->ai_content_status);
        $this->assertSame('draft', $product->status instanceof \BackedEnum ? $product->status->value : (string) $product->status);
        $this->assertFalse($result['published']);
        $this->assertStringContainsString('merchant review', (string) $product->ai_description_draft);
    }

    public function test_authorized_state_and_privacy_on_errors(): void
    {
        config(['shopmind.ai.live_calls_authorized' => true]);
        $report = app(AiProviderReadinessService::class)->report();
        $this->assertSame(AiProviderReadinessService::STATE_AUTHORIZED, $report['openai']['readiness']);
        $this->assertFalse($report['live_verified_claim']);

        $forecast = collect($report['features'])->firstWhere('code', 'forecasting');
        $fraud = collect($report['features'])->firstWhere('code', 'fraud_scoring');
        $visual = collect($report['features'])->firstWhere('code', 'visual_search');
        $this->assertSame(AiProviderReadinessService::STATE_MOCKED, $forecast['readiness']);
        $this->assertSame(AiProviderReadinessService::STATE_MOCKED, $fraud['readiness']);
        $this->assertSame(AiProviderReadinessService::STATE_MOCKED, $visual['readiness']);
    }
}
