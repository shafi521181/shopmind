<?php

namespace Tests\Feature\Api\V1\Ai;

use App\Enums\StaffRole;
use App\Models\AiSession;
use App\Models\AiUsageLog;
use App\Models\Brand;
use App\Models\Category;
use App\Models\InventoryBalance;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Setting;
use App\Models\User;
use App\Support\Money;
use Database\Seeders\RbacSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AiAdminReadinessTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_status_hides_secrets_and_reports_real_usage(): void
    {
        Http::preventStrayRequests();
        $this->seed(RbacSeeder::class);
        $admin = User::factory()->staff(StaffRole::Admin)->create();

        $this->getJson('/api/v1/staff/ai/config')->assertUnauthorized();

        $this->actingAs($admin);
        $config = $this->getJson('/api/v1/staff/ai/config')->assertOk()->json('data');
        $this->assertArrayNotHasKey('api_key', $config);
        $this->assertArrayNotHasKey('api_key', $config['openai']);
        $this->assertFalse($config['live_calls_authorized']);
        $this->assertSame('environment', $config['settings_authority']['live_calls_authorized']);
        $this->assertSame('environment', $config['settings_authority']['model']);
        $this->assertSame('database', $config['settings_authority']['assistant_enabled']);
        $this->assertArrayHasKey('output_token_limit', $config['read_only']);

        AiUsageLog::query()->create([
            'request_id' => 'req-ai1d-cost',
            'endpoint' => 'ai.chat',
            'provider' => 'sandbox',
            'is_sandbox' => true,
            'status' => 'ok',
            'latency_ms' => 12,
            'prompt_tokens' => 4,
            'completion_tokens' => 6,
            'meta' => ['estimated_cost_minor' => 25, 'catalog_ms' => 9, 'provider_ms' => 3],
            'occurred_at' => now(),
        ]);

        $withoutPrice = $this->getJson('/api/v1/staff/ai/usage/summary')->assertOk()->json('data');
        $this->assertNull($withoutPrice['estimated_cost_minor']);
        $this->assertSame('Not available', $withoutPrice['unavailable']['estimated_cost_minor']);
        $this->assertNull($withoutPrice['rate_limit_events']);
        $this->assertSame('Not available', $withoutPrice['unavailable']['rate_limit_events']);
        $this->assertSame(9, $withoutPrice['catalog_latency_ms']);
        $this->assertSame(1, $withoutPrice['successful_requests']);
        $this->assertSame(0, $withoutPrice['provider_request_count']);

        config([
            'shopmind.ai.pricing.input_per_million_minor' => 100,
            'shopmind.ai.pricing.output_per_million_minor' => 200,
        ]);
        $this->getJson('/api/v1/staff/ai/usage/summary')
            ->assertOk()
            ->assertJsonPath('data.estimated_cost_minor', 25);
    }

    public function test_staff_session_view_masks_the_bearer_token(): void
    {
        $this->seed(RbacSeeder::class);
        $admin = User::factory()->staff(StaffRole::Admin)->create();
        $token = $this->postJson('/api/v1/ai/sessions')->assertCreated()->json('data.session_token');
        $sessionId = AiSession::query()->where('session_token', $token)->value('id');

        $this->actingAs($admin);
        $listed = $this->getJson('/api/v1/staff/ai/sessions')->assertOk()->json('data.data.0.session_token');
        $this->assertNotSame($token, $listed);
        $this->assertStringContainsString('…', (string) $listed);

        $detail = $this->getJson('/api/v1/staff/ai/sessions/'.$sessionId)->assertOk()->json('data');
        $this->assertNotSame($token, $detail['session_token']);
        $this->assertArrayNotHasKey('context', $detail);
    }

    public function test_assistant_toggle_blocks_chat_and_leaves_catalog_routes_open(): void
    {
        Setting::query()->create([
            'group' => 'ai',
            'key' => 'assistant_enabled',
            'value' => false,
        ]);

        $this->postJson('/api/v1/ai/sessions')
            ->assertForbidden()
            ->assertJsonPath('code', 'ai_feature_disabled');

        $this->getJson('/api/v1/catalog/products')->assertOk();
    }

    public function test_second_turn_uses_the_current_catalog_price(): void
    {
        Http::preventStrayRequests();
        ['product' => $shirt, 'variant' => $variant] = $this->publish('Linen Shirt', 1500);
        $token = $this->postJson('/api/v1/ai/sessions')->assertCreated()->json('data.session_token');

        $this->postJson('/api/v1/ai/sessions/'.$token.'/chat', [
            'message' => 'Show me shirts under 2000 taka',
        ])->assertOk()
            ->assertJsonPath('data.products.0.id', $shirt->id)
            ->assertJsonPath('data.products.0.price_amount_minor', Money::toMinor(1500));

        $shirt->update(['default_price_amount_minor' => Money::toMinor(4500)]);
        $variant->update(['price_amount_minor' => Money::toMinor(4500)]);

        $again = $this->postJson('/api/v1/ai/sessions/'.$token.'/chat', [
            'message' => 'Show me shirts under 2000 taka',
        ])->assertOk();
        $this->assertNotContains($shirt->id, collect($again->json('data.products'))->pluck('id'));

        $fresh = $this->postJson('/api/v1/ai/sessions')->assertCreated()->json('data.session_token');
        $this->postJson('/api/v1/ai/sessions/'.$fresh.'/chat', [
            'message' => 'Show me shirts',
        ])->assertOk()
            ->assertJsonPath('data.products.0.price_amount_minor', Money::toMinor(4500));
    }

    public function test_customer_cannot_resume_another_customers_session(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $this->actingAs($owner);
        $token = $this->postJson('/api/v1/ai/sessions')->assertCreated()->json('data.session_token');

        $this->actingAs($other);
        $this->postJson('/api/v1/ai/sessions/'.$token.'/chat', ['message' => 'Show me shirts'])
            ->assertForbidden()
            ->assertJsonPath('code', 'ai_session_forbidden');
    }

    /**
     * @return array{product: Product, variant: ProductVariant}
     */
    private function publish(string $name, int $priceMajor): array
    {
        $suffix = uniqid();
        $category = Category::factory()->create(['name' => 'Apparel '.$suffix, 'slug' => 'apparel-'.$suffix, 'is_active' => true]);
        $brand = Brand::factory()->create(['name' => 'House '.$suffix, 'slug' => 'house-'.$suffix, 'is_active' => true]);
        $product = Product::factory()->create([
            'name' => $name,
            'slug' => str($name)->slug().'-'.$suffix,
            'status' => 'published',
            'published_at' => now()->subHour(),
            'category_id' => $category->id,
            'brand_id' => $brand->id,
            'default_price_amount_minor' => Money::toMinor($priceMajor),
            'summary' => $name,
        ]);
        $variant = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'name' => 'Default',
            'sku' => 'SKU-'.$suffix,
            'price_amount_minor' => Money::toMinor($priceMajor),
            'status' => 'active',
            'is_default' => true,
        ]);
        InventoryBalance::factory()->create([
            'product_variant_id' => $variant->id,
            'on_hand' => 4,
            'reserved' => 0,
            'damaged' => 0,
            'quarantine' => 0,
            'blocked' => 0,
        ]);

        return ['product' => $product, 'variant' => $variant];
    }
}
