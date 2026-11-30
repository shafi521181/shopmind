<?php

namespace Tests\Feature\Api\V1\Payments;

use App\Enums\PaymentStatus;
use App\Enums\StaffRole;
use App\Models\InventoryBalance;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use App\Models\Warehouse;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PaymentFinalSecurityAcceptanceTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_cannot_mark_online_order_paid_without_provider_confirmation(): void
    {
        $support = User::factory()->staff(StaffRole::Support)->create();
        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $order = $this->placeOrder('sslcommerz');

        $this->actingAs($support)
            ->postJson("/api/v1/staff/orders/{$order->order_number}/payment-status", [
                'payment_status' => 'paid',
            ])
            ->assertForbidden();

        $this->actingAs($manager)
            ->postJson("/api/v1/staff/orders/{$order->order_number}/payment-status", [
                'payment_status' => 'paid',
                'note' => 'privilege forgery',
            ])
            ->assertStatus(422)
            ->assertJsonPath('code', 'online_provider_confirmation_required');

        $this->assertSame(PaymentStatus::Pending, $order->fresh()->payment_status);

        // Duplicate failed update is idempotent once applied.
        $this->actingAs($manager)
            ->postJson("/api/v1/staff/orders/{$order->order_number}/payment-status", [
                'payment_status' => 'failed',
                'note' => 'ops fail',
            ])
            ->assertOk();

        $this->actingAs($manager)
            ->postJson("/api/v1/staff/orders/{$order->order_number}/payment-status", [
                'payment_status' => 'failed',
                'note' => 'duplicate',
            ])
            ->assertOk()
            ->assertJsonPath('data.payment_status', 'failed');

        $this->actingAs($manager)
            ->postJson("/api/v1/staff/orders/{$order->order_number}/payment-status", [
                'payment_status' => 'refunded',
            ])
            ->assertStatus(422)
            ->assertJsonPath('code', 'refund_service_required');
    }

    public function test_sandbox_and_bkash_methods_also_block_manual_paid(): void
    {
        $manager = User::factory()->staff(StaffRole::Manager)->create();

        foreach (['sandbox', 'bkash'] as $method) {
            $order = Order::factory()->create([
                'payment_method_code' => $method,
                'payment_status' => PaymentStatus::Pending->value,
                'status' => 'placed',
            ]);
            $this->actingAs($manager)
                ->postJson("/api/v1/staff/orders/{$order->order_number}/payment-status", [
                    'payment_status' => 'authorized',
                ])
                ->assertStatus(422)
                ->assertJsonPath('code', 'online_provider_confirmation_required');
            $this->assertSame(PaymentStatus::Pending, $order->fresh()->payment_status);
        }
    }

    public function test_cod_paid_still_requires_collection_not_manual_override(): void
    {
        $manager = User::factory()->staff(StaffRole::Manager)->create();
        $order = $this->placeOrder('cod');

        $this->actingAs($manager)
            ->postJson("/api/v1/staff/orders/{$order->order_number}/payment-status", [
                'payment_status' => 'paid',
            ])
            ->assertStatus(422)
            ->assertJsonPath('code', 'cod_collection_required');

        $this->assertSame(PaymentStatus::Pending, $order->fresh()->payment_status);
    }

    private function placeOrder(string $method): Order
    {
        $warehouse = Warehouse::query()->where('is_default', true)->where('status', 'active')->first()
            ?? Warehouse::factory()->create(['is_default' => true, 'status' => 'active']);
        $product = Product::factory()->create(['status' => 'published', 'published_at' => now()->subHour()]);
        $variant = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'price_amount_minor' => Money::toMinor(800),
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

        $session = $this->withHeader('X-Cart-Token', $cart->headers->get('X-Cart-Token'))
            ->postJson('/api/v1/checkout/sessions', [
                'email' => 'pay-final@example.com',
                'shipping_method_code' => 'standard',
                'payment_method_code' => $method,
                'idempotency_key' => 'pay-final-'.uniqid(),
                'shipping_address' => [
                    'name' => 'Pay Final',
                    'phone' => '01700000999',
                    'line1' => '99 Final Rd',
                    'district' => 'Dhaka',
                    'division' => 'Dhaka',
                ],
            ])->assertCreated();

        $submitted = $this->postJson(
            '/api/v1/checkout/sessions/'.$session->json('data.checkout_token').'/submit'
        )->assertCreated();

        return Order::query()->where('order_number', $submitted->json('data.order_number'))->firstOrFail();
    }
}
