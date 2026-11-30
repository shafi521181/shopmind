<?php

namespace Tests\Feature\Api\V1\Commerce;

use App\Enums\CartStatus;
use App\Enums\ProductStatus;
use App\Enums\VariantStatus;
use App\Models\Cart;
use App\Models\CartItem;
use App\Models\CartRecoveryToken;
use App\Models\ConsentRecord;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use App\Models\Warehouse;
use App\Services\Commerce\AbandonedCart\AbandonedCartRecoveryService;
use App\Services\Commerce\AbandonedCart\CartRecoveryTokenService;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;
use Tests\TestCase;

class Abandon11RecoveryExperienceTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config([
            'shopmind.abandoned_cart.enabled' => true,
            'shopmind.abandoned_cart.transport' => 'mock',
            'shopmind.abandoned_cart.live_sends_authorized' => false,
            'shopmind.abandoned_cart.token_ttl_hours' => 72,
        ]);
        Http::fake();
        Queue::fake();
    }

    /**
     * @return array{cart: Cart, user: User, variant: ProductVariant, plain: string}
     */
    private function cartWithToken(array $productOverrides = [], array $variantOverrides = []): array
    {
        $user = User::factory()->create(['email_verified_at' => now()]);
        ConsentRecord::query()->create([
            'user_id' => $user->id,
            'purpose' => 'marketing_email',
            'status' => 'granted',
            'source' => 'test',
            'captured_at' => now(),
        ]);

        $warehouse = Warehouse::factory()->create([
            'code' => 'RWH'.Str::upper(Str::random(4)),
            'is_default' => true,
            'status' => 'active',
        ]);

        $product = Product::factory()->create(array_merge([
            'status' => ProductStatus::Published,
            'published_at' => now()->subDay(),
        ], $productOverrides));

        $variant = ProductVariant::factory()->create(array_merge([
            'product_id' => $product->id,
            'price_amount_minor' => Money::toMinor(800),
            'is_default' => true,
            'status' => VariantStatus::Active,
        ], $variantOverrides));

        $cart = Cart::query()->create([
            'cart_token' => (string) Str::uuid(),
            'user_id' => $user->id,
            'warehouse_id' => $warehouse->id,
            'status' => CartStatus::Open,
            'currency_code' => 'BDT',
            'expires_at' => now()->addDays(2),
        ]);
        CartItem::query()->create([
            'cart_id' => $cart->id,
            'product_variant_id' => $variant->id,
            'quantity' => 2,
            'unit_price_amount_minor' => Money::toMinor(500),
            'currency_code' => 'BDT',
        ]);

        $mint = app(CartRecoveryTokenService::class)->mint($cart, 1);

        return [
            'cart' => $cart->fresh(['items']),
            'user' => $user,
            'variant' => $variant,
            'plain' => $mint['plain'],
        ];
    }

    public function test_valid_token_restores_cart_with_live_price_refresh(): void
    {
        $fx = $this->cartWithToken();

        $res = $this->postJson('/api/v1/cart/recover', ['token' => $fx['plain']])
            ->assertOk()
            ->assertJsonPath('data.resumed', true)
            ->assertJsonPath('data.cart_id', $fx['cart']->id);

        $payload = $res->json('data');
        $this->assertArrayNotHasKey('email', $payload);
        $this->assertArrayNotHasKey('user', $payload);
        $this->assertSame($fx['cart']->cart_token, $res->headers->get('X-Cart-Token'));

        // Live catalog price applied (800), not stale cart snapshot (500).
        $this->assertSame(Money::toMinor(800), $payload['cart']['items'][0]['unit_price_amount_minor']);
        $this->assertNotNull($fx['cart']->fresh()->recovery_clicked_at);
    }

    public function test_expired_used_and_converted_tokens_fail_safely(): void
    {
        $fx = $this->cartWithToken();
        $token = CartRecoveryToken::query()->where('cart_id', $fx['cart']->id)->firstOrFail();
        $token->forceFill(['expires_at' => now()->subHour()])->save();

        $this->postJson('/api/v1/cart/recover', ['token' => $fx['plain']])
            ->assertStatus(410)
            ->assertJsonPath('code', 'recovery_token_expired');

        $fx2 = $this->cartWithToken();
        $this->postJson('/api/v1/cart/recover', ['token' => $fx2['plain']])->assertOk();
        $this->postJson('/api/v1/cart/recover', ['token' => $fx2['plain']])
            ->assertStatus(410)
            ->assertJsonPath('code', 'recovery_token_used');

        $fx3 = $this->cartWithToken();
        $fx3['cart']->forceFill(['status' => CartStatus::Converted])->save();
        $this->postJson('/api/v1/cart/recover', ['token' => $fx3['plain']])
            ->assertStatus(410)
            ->assertJsonPath('code', 'recovery_cart_converted');
    }

    public function test_cross_account_recovery_is_forbidden(): void
    {
        $fx = $this->cartWithToken();
        $other = User::factory()->create();

        $this->actingAs($other)
            ->postJson('/api/v1/cart/recover', ['token' => $fx['plain']])
            ->assertStatus(403)
            ->assertJsonPath('code', 'recovery_cart_forbidden');

        // Token remains usable for the rightful owner.
        $this->actingAs($fx['user'])
            ->postJson('/api/v1/cart/recover', ['token' => $fx['plain']])
            ->assertOk();
    }

    public function test_unavailable_product_yields_partial_or_empty_recovery(): void
    {
        $fx = $this->cartWithToken();
        $fx['variant']->forceFill(['status' => VariantStatus::Inactive])->save();

        $this->postJson('/api/v1/cart/recover', ['token' => $fx['plain']])
            ->assertStatus(422)
            ->assertJsonPath('code', 'recovery_cart_empty');
    }

    public function test_guest_current_bag_merges_instead_of_blind_overwrite(): void
    {
        $product = Product::factory()->create([
            'status' => ProductStatus::Published,
            'published_at' => now()->subDay(),
        ]);
        $variantA = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'price_amount_minor' => Money::toMinor(100),
            'is_default' => true,
            'status' => VariantStatus::Active,
            'sku' => 'REC-A',
        ]);
        $variantB = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'price_amount_minor' => Money::toMinor(200),
            'is_default' => false,
            'status' => VariantStatus::Active,
            'sku' => 'REC-B',
        ]);

        $recovered = Cart::query()->create([
            'cart_token' => (string) Str::uuid(),
            'user_id' => null,
            'status' => CartStatus::Open,
            'currency_code' => 'BDT',
            'expires_at' => now()->addDay(),
        ]);
        CartItem::query()->create([
            'cart_id' => $recovered->id,
            'product_variant_id' => $variantA->id,
            'quantity' => 1,
            'unit_price_amount_minor' => Money::toMinor(100),
            'currency_code' => 'BDT',
        ]);
        $plain = app(CartRecoveryTokenService::class)->mint($recovered, 1)['plain'];

        $current = Cart::query()->create([
            'cart_token' => (string) Str::uuid(),
            'user_id' => null,
            'status' => CartStatus::Open,
            'currency_code' => 'BDT',
            'expires_at' => now()->addDay(),
        ]);
        CartItem::query()->create([
            'cart_id' => $current->id,
            'product_variant_id' => $variantB->id,
            'quantity' => 1,
            'unit_price_amount_minor' => Money::toMinor(200),
            'currency_code' => 'BDT',
        ]);

        $res = $this->withHeader('X-Cart-Token', $current->cart_token)
            ->postJson('/api/v1/cart/recover', ['token' => $plain, 'merge' => true])
            ->assertOk();

        $this->assertSame($current->cart_token, $res->headers->get('X-Cart-Token'));
        $skus = collect($res->json('data.cart.items'))->pluck('sku')->sort()->values()->all();
        $this->assertSame(['REC-A', 'REC-B'], $skus);
        $this->assertSame(CartStatus::Abandoned, $recovered->fresh()->status);
    }

    public function test_service_redeem_preserves_attribution_click_without_fake_conversion(): void
    {
        $fx = $this->cartWithToken();
        $service = app(AbandonedCartRecoveryService::class);
        $result = $service->redeem($fx['plain'], $fx['user'], null);

        $this->assertTrue($result['ok']);
        $cart = $fx['cart']->fresh();
        $this->assertNotNull($cart->recovery_clicked_at);
        $this->assertNull($cart->recovered_at);
        $this->assertNotSame('recovered', $cart->recovery_status);
    }
}
