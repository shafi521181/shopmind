<?php

namespace Tests\Feature\Api\V1\Payments;

use App\Models\InventoryBalance;
use App\Models\Order;
use App\Models\PaymentAttempt;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Warehouse;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StorefrontOnlinePaymentFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_payment_methods_catalog_exposes_cod_and_online_options(): void
    {
        $this->getJson('/api/v1/payments/methods')
            ->assertOk()
            ->assertJsonPath('data.sandbox_default', true)
            ->assertJsonPath('data.methods.0.code', 'cod')
            ->assertJsonPath('data.methods.1.code', 'sslcommerz')
            ->assertJsonPath('data.methods.2.code', 'bkash');
    }

    public function test_cod_checkout_unchanged_and_rejects_online_initiate(): void
    {
        ['order' => $order, 'guest_token' => $token] = $this->placeOrder('cod');

        $this->assertSame('cod', $order->payment_method_code);
        $this->assertSame('pending', $order->payment_status->value);

        $this->postJson("/api/v1/orders/{$order->order_number}/payments/initiate", [
            'provider' => 'sandbox',
            'guest_access_token' => $token,
            'idempotency_key' => 'cod-should-fail',
        ])->assertStatus(422)
            ->assertJsonPath('code', 'cod_not_online');
    }

    public function test_guest_online_initiate_is_idempotent_and_sandbox_complete_marks_paid_via_server(): void
    {
        ['order' => $order, 'guest_token' => $token] = $this->placeOrder('sslcommerz');

        $this->postJson("/api/v1/orders/{$order->order_number}/payments/initiate", [
            'provider' => 'sslcommerz',
            'guest_access_token' => $token,
            'idempotency_key' => 'pay-1a-live-missing',
        ])->assertStatus(503)
            ->assertJsonPath('code', 'payment_provider_unavailable');

        $first = $this->postJson("/api/v1/orders/{$order->order_number}/payments/initiate", [
            'provider' => 'sandbox',
            'guest_access_token' => $token,
            'idempotency_key' => 'pay-1a-guest-1',
        ])->assertCreated();

        $this->assertTrue($first->json('data.is_sandbox'));
        $this->assertNotEmpty($first->json('data.redirect_url'));
        $this->assertStringContainsString('/checkout/sandbox-pay', (string) $first->json('data.redirect_url'));
        $this->assertStringContainsString('sandbox', strtolower((string) $first->json('data.warning')));

        $second = $this->postJson("/api/v1/orders/{$order->order_number}/payments/initiate", [
            'provider' => 'sandbox',
            'guest_access_token' => $token,
            'idempotency_key' => 'pay-1a-guest-1',
        ])->assertCreated();

        $this->assertSame($first->json('data.attempt_ref'), $second->json('data.attempt_ref'));

        $attemptRef = $first->json('data.attempt_ref');
        $this->postJson("/api/v1/payments/sandbox/{$attemptRef}/complete", [
            'result' => 'success',
            'guest_access_token' => $token,
        ])->assertOk()
            ->assertJsonPath('data.is_sandbox', true);

        $this->assertSame('paid', $order->fresh()->payment_status->value);
        $this->assertSame('succeeded', PaymentAttempt::query()->where('attempt_ref', $attemptRef)->value('status'));

        // Browser return alone is not an API — duplicate sandbox complete is idempotent.
        $this->postJson("/api/v1/payments/sandbox/{$attemptRef}/complete", [
            'result' => 'success',
            'guest_access_token' => $token,
        ])->assertOk();
    }

    public function test_guest_initiate_rejects_bad_token_and_cancel_does_not_pay(): void
    {
        ['order' => $order, 'guest_token' => $token] = $this->placeOrder('bkash');

        $this->postJson("/api/v1/orders/{$order->order_number}/payments/initiate", [
            'provider' => 'bkash',
            'guest_access_token' => 'wrong-token',
            'idempotency_key' => 'bad-token',
        ])->assertStatus(401);

        $this->postJson("/api/v1/orders/{$order->order_number}/payments/initiate", [
            'provider' => 'bkash',
            'guest_access_token' => $token,
            'idempotency_key' => 'pay-1a-bkash-missing',
        ])->assertStatus(503);

        $ok = $this->postJson("/api/v1/orders/{$order->order_number}/payments/initiate", [
            'provider' => 'sandbox',
            'guest_access_token' => $token,
            'idempotency_key' => 'pay-1a-cancel',
        ])->assertCreated();

        $this->postJson('/api/v1/payments/sandbox/'.$ok->json('data.attempt_ref').'/complete', [
            'result' => 'cancel',
            'guest_access_token' => $token,
        ])->assertOk();

        $this->assertNotSame('paid', $order->fresh()->payment_status->value);
    }

    /**
     * @return array{order: Order, guest_token: string}
     */
    private function placeOrder(string $paymentMethod): array
    {
        $warehouse = Warehouse::factory()->create(['is_default' => true, 'status' => 'active']);
        $product = Product::factory()->create(['status' => 'published', 'published_at' => now()->subHour()]);
        $variant = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'price_amount_minor' => Money::toMinor(1200),
            'status' => 'active',
        ]);
        InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 20,
        ]);

        $cart = $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variant->id,
            'quantity' => 1,
        ])->assertOk();
        $token = $cart->headers->get('X-Cart-Token');

        $session = $this->withHeader('X-Cart-Token', $token)->postJson('/api/v1/checkout/sessions', [
            'email' => 'pay1a@example.com',
            'shipping_method_code' => 'standard',
            'payment_method_code' => $paymentMethod,
            'idempotency_key' => 'pay1a-'.uniqid(),
            'shipping_address' => [
                'name' => 'Pay1A Guest',
                'phone' => '01700000111',
                'line1' => '11 Payment Lane',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
        ])->assertCreated();

        $submitted = $this->postJson('/api/v1/checkout/sessions/'.$session->json('data.checkout_token').'/submit')
            ->assertCreated();

        $order = Order::query()->where('order_number', $submitted->json('data.order_number'))->firstOrFail();
        $guestToken = (string) $submitted->json('data.guest_access_token');
        $this->assertNotSame('', $guestToken);

        return ['order' => $order, 'guest_token' => $guestToken];
    }
}
