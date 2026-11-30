<?php

namespace Tests\Feature\Api\V1\Payments;

use App\Enums\PaymentAttemptStatus;
use App\Enums\PaymentStatus;
use App\Enums\StaffRole;
use App\Models\InventoryBalance;
use App\Models\Order;
use App\Models\PaymentAttempt;
use App\Models\PaymentTransaction;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Refund;
use App\Models\User;
use App\Models\Warehouse;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PaymentSettingsRefundAdminTest extends TestCase
{
    use RefreshDatabase;

    public function test_payment_settings_rbac_and_secret_free_overview(): void
    {
        $support = User::factory()->staff(StaffRole::Support)->create();
        $this->actingAs($support)
            ->getJson('/api/v1/staff/payments/settings')
            ->assertForbidden();

        $admin = User::factory()->staff(StaffRole::Admin)->create();
        $res = $this->actingAs($admin)
            ->getJson('/api/v1/staff/payments/settings')
            ->assertOk()
            ->json('data');

        $this->assertTrue($res['sandbox_default']);
        $this->assertArrayHasKey('secrets_note', $res);
        $this->assertFalse($res['live_verified_claim'] ?? true);
        $payload = json_encode($res);
        // Credential *values* must never appear. Env *key names* in readiness onboarding are OK.
        $this->assertStringNotContainsString('"store_password":', (string) $payload);
        $this->assertStringNotContainsString('"app_secret":', (string) $payload);
        $this->assertStringNotContainsString('"password":', (string) $payload);

        $codes = collect($res['methods'])->pluck('code')->all();
        $this->assertSame(['cod', 'sslcommerz', 'bkash'], $codes);
    }

    public function test_cannot_enable_live_provider_without_credentials(): void
    {
        config([
            'shopmind.payments.sslcommerz.enabled' => false,
            'shopmind.payments.sslcommerz.store_id' => null,
            'shopmind.payments.sslcommerz.store_password' => null,
        ]);

        $admin = User::factory()->staff(StaffRole::Admin)->create();
        $this->actingAs($admin)
            ->putJson('/api/v1/staff/payments/settings', [
                'methods' => ['sslcommerz' => true],
            ])
            ->assertStatus(422)
            ->assertJsonPath('code', 'payment_credentials_missing');
    }

    public function test_enable_with_credentials_and_disable_cod_affects_catalog(): void
    {
        config([
            'shopmind.payments.sslcommerz.enabled' => false,
            'shopmind.payments.sslcommerz.store_id' => 'testbox',
            'shopmind.payments.sslcommerz.store_password' => 'qwerty',
            'shopmind.payments.sslcommerz.sandbox' => true,
            'shopmind.commerce.cod.enabled' => true,
        ]);

        $admin = User::factory()->staff(StaffRole::Admin)->create();
        $this->actingAs($admin)
            ->putJson('/api/v1/staff/payments/settings', [
                'methods' => [
                    'sslcommerz' => true,
                    'cod' => false,
                ],
            ])
            ->assertOk()
            ->assertJsonPath('data.methods.0.enabled', false)
            ->assertJsonPath('data.methods.1.enabled', true);

        $methods = $this->getJson('/api/v1/payments/methods')->assertOk()->json('data.methods');
        $byCode = collect($methods)->keyBy('code');
        $this->assertFalse($byCode['cod']['available']);
        $this->assertTrue($byCode['sslcommerz']['available']);
        $this->assertTrue($byCode['sslcommerz']['provider_configured']);
    }

    public function test_transactions_list_includes_order_provider_amount_without_secrets(): void
    {
        $order = $this->seedPaidSandboxOrder();
        $attempt = PaymentAttempt::query()->where('order_id', $order->id)->firstOrFail();
        PaymentTransaction::query()->create([
            'transaction_ref' => 'TXN-PAY1D',
            'idempotency_key' => 'txn-pay1d-1',
            'payment_attempt_id' => $attempt->id,
            'order_id' => $order->id,
            'type' => 'capture',
            'status' => 'posted',
            'currency_code' => 'BDT',
            'amount_minor' => $order->total_amount_minor,
            'provider_txn_id' => 'sandbox_cap_1',
            'raw_provider_payload' => [
                'note' => 'ok',
                'store_password' => 'SHOULD_NOT_LEAK',
                'signature' => 'SHOULD_NOT_LEAK',
            ],
            'is_sandbox' => true,
            'posted_at' => now(),
        ]);

        $finance = User::factory()->staff(StaffRole::Manager)->create();
        $row = $this->actingAs($finance)
            ->getJson('/api/v1/staff/finance/transactions')
            ->assertOk()
            ->json('data.data.0');

        $this->assertSame($order->order_number, $row['order_number']);
        $this->assertSame('sandbox', $row['provider']);
        $this->assertSame('BDT', $row['currency_code']);
        $this->assertSame((int) $order->total_amount_minor, (int) $row['amount_minor']);
        $this->assertArrayHasKey('created_at', $row);
        $this->assertArrayNotHasKey('store_password', $row['safe_payload'] ?? []);
        $this->assertArrayNotHasKey('signature', $row['safe_payload'] ?? []);
    }

    public function test_refund_rbac_idempotency_and_over_refund_guard(): void
    {
        $order = $this->seedPaidSandboxOrder();
        $support = User::factory()->staff(StaffRole::Support)->create();
        $this->actingAs($support)
            ->postJson('/api/v1/staff/finance/orders/'.$order->order_number.'/refunds', [
                'amount_minor' => 100,
                'idempotency_key' => 'rf-deny',
            ])
            ->assertForbidden();

        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $first = $this->actingAs($manager)
            ->postJson('/api/v1/staff/finance/orders/'.$order->order_number.'/refunds', [
                'amount_minor' => 500,
                'idempotency_key' => 'rf-pay1d-1',
            ])
            ->assertCreated()
            ->json('data');

        $dup = $this->actingAs($manager)
            ->postJson('/api/v1/staff/finance/orders/'.$order->order_number.'/refunds', [
                'amount_minor' => 500,
                'idempotency_key' => 'rf-pay1d-1',
            ])
            ->assertCreated()
            ->json('data');

        $this->assertSame($first['id'], $dup['id']);
        $this->assertSame(1, Refund::query()->count());

        $this->actingAs($manager)
            ->postJson('/api/v1/staff/finance/orders/'.$order->order_number.'/refunds', [
                'amount_minor' => (int) $order->total_amount_minor,
                'idempotency_key' => 'rf-pay1d-over',
            ])
            ->assertStatus(422)
            ->assertJsonPath('code', 'refund_exceeds_total');

        $this->actingAs($manager)
            ->getJson('/api/v1/staff/finance/refunds/'.$first['id'])
            ->assertOk()
            ->assertJsonPath('data.refund_ref', $first['refund_ref']);
    }

    private function seedPaidSandboxOrder(): Order
    {
        $warehouse = Warehouse::factory()->create(['is_default' => true, 'status' => 'active']);
        $product = Product::factory()->create(['status' => 'published', 'published_at' => now()->subHour()]);
        $variant = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'price_amount_minor' => Money::toMinor(900),
            'status' => 'active',
        ]);
        InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => 25,
        ]);

        $cart = $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variant->id,
            'quantity' => 1,
        ])->assertOk();

        $session = $this->withHeader('X-Cart-Token', $cart->headers->get('X-Cart-Token'))
            ->postJson('/api/v1/checkout/sessions', [
                'email' => 'pay1d@example.com',
                'shipping_method_code' => 'standard',
                'payment_method_code' => 'sslcommerz',
                'idempotency_key' => 'pay1d-'.uniqid(),
                'shipping_address' => [
                    'name' => 'Pay1D Guest',
                    'phone' => '01700000333',
                    'line1' => '33 Admin Rd',
                    'district' => 'Dhaka',
                    'division' => 'Dhaka',
                ],
            ])->assertCreated();

        $submitted = $this->postJson(
            '/api/v1/checkout/sessions/'.$session->json('data.checkout_token').'/submit'
        )->assertCreated();

        $order = Order::query()->where('order_number', $submitted->json('data.order_number'))->firstOrFail();
        $token = (string) $submitted->json('data.guest_access_token');

        $init = $this->postJson("/api/v1/orders/{$order->order_number}/payments/initiate", [
            'provider' => 'sandbox',
            'guest_access_token' => $token,
            'idempotency_key' => 'pay1d-init-'.uniqid(),
            'simulate' => 'success',
        ])->assertCreated()->json('data');

        $this->postJson('/api/v1/payments/sandbox/'.$init['attempt_ref'].'/complete', [
            'result' => 'success',
            'guest_access_token' => $token,
        ])->assertOk();

        $order->refresh();
        $this->assertSame(PaymentStatus::Paid, $order->payment_status);

        $attempt = PaymentAttempt::query()->where('attempt_ref', $init['attempt_ref'])->firstOrFail();
        $this->assertSame(PaymentAttemptStatus::Captured->value, $attempt->status);

        return $order;
    }
}
