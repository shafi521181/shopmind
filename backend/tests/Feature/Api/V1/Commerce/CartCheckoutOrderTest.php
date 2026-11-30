<?php

namespace Tests\Feature\Api\V1\Commerce;

use App\Enums\PaymentStatus;
use App\Enums\StaffRole;
use App\Models\Coupon;
use App\Models\InventoryBalance;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use App\Models\Warehouse;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CartCheckoutOrderTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @return array{warehouse: Warehouse, variant: ProductVariant}
     */
    private function seedSellableSku(int $onHand = 10): array
    {
        $warehouse = Warehouse::factory()->create(['code' => 'WH-MAIN', 'is_default' => true, 'status' => 'active']);
        $product = Product::factory()->create(['status' => 'published', 'published_at' => now()->subHour()]);
        $variant = ProductVariant::factory()->create([
            'product_id' => $product->id,
            'sku' => 'SKU-CART-1',
            'price_amount_minor' => Money::toMinor(1000),
            'status' => 'active',
            'is_default' => true,
        ]);
        InventoryBalance::factory()->create([
            'warehouse_id' => $warehouse->id,
            'product_variant_id' => $variant->id,
            'on_hand' => $onHand,
            'reserved' => 0,
        ]);

        return compact('warehouse', 'variant');
    }

    public function test_guest_cart_add_recalculates_server_totals(): void
    {
        ['variant' => $variant] = $this->seedSellableSku();

        $response = $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variant->id,
            'quantity' => 2,
        ])->assertOk();

        $token = $response->headers->get('X-Cart-Token');
        $this->assertNotEmpty($token);
        $response->assertJsonPath('data.totals.subtotal_amount_minor', Money::toMinor(2000))
            ->assertJsonPath('data.totals.total_amount_minor', Money::toMinor(2000));

        // Browser-sent fake total is ignored — GET recalculates from server.
        $this->withHeader('X-Cart-Token', $token)
            ->getJson('/api/v1/cart')
            ->assertOk()
            ->assertJsonPath('data.totals.subtotal_amount_minor', Money::toMinor(2000));
    }

    public function test_cart_merge_on_authentication(): void
    {
        ['variant' => $variant] = $this->seedSellableSku();
        $user = User::factory()->create(['password' => 'Password1']);

        $guest = $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variant->id,
            'quantity' => 1,
        ])->assertOk();
        $token = $guest->headers->get('X-Cart-Token');

        $this->actingAs($user);
        $merged = $this->withHeader('X-Cart-Token', $token)
            ->postJson('/api/v1/cart/merge')
            ->assertOk();

        $this->assertSame($user->id, \App\Models\Cart::query()->where('cart_token', $merged->json('data.cart_token'))->value('user_id'));
        $merged->assertJsonPath('data.items.0.quantity', 1);
    }

    public function test_coupon_validation_and_checkout_idempotent_submit(): void
    {
        ['variant' => $variant] = $this->seedSellableSku(5);

        Coupon::query()->create([
            'code' => 'SAVE10',
            'status' => 'active',
            'discount_type' => 'percent_off',
            'discount_value' => 10,
            'redemption_count' => 0,
        ]);

        $cart = $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variant->id,
            'quantity' => 2,
        ])->assertOk();
        $token = $cart->headers->get('X-Cart-Token');

        $this->withHeader('X-Cart-Token', $token)
            ->postJson('/api/v1/cart/coupon', ['code' => 'SAVE10'])
            ->assertOk()
            ->assertJsonPath('data.totals.discount_amount_minor', Money::toMinor(200));

        $session = $this->withHeader('X-Cart-Token', $token)
            ->postJson('/api/v1/checkout/sessions', [
                'email' => 'guest@example.com',
                'shipping_method_code' => 'standard',
                'payment_method_code' => 'cod',
                'idempotency_key' => 'checkout-retry-1',
                'shipping_address' => [
                    'name' => 'Guest Buyer',
                    'phone' => '01700000001',
                    'line1' => '1 Test Street',
                    'district' => 'Dhaka',
                    'division' => 'Dhaka',
                ],
            ])->assertCreated();

        $checkoutToken = $session->json('data.checkout_token');
        $this->assertSame('pending', $session->json('data.status'));

        $first = $this->postJson("/api/v1/checkout/sessions/{$checkoutToken}/submit")->assertCreated();
        $second = $this->postJson("/api/v1/checkout/sessions/{$checkoutToken}/submit")->assertOk();

        $this->assertSame($first->json('data.order_number'), $second->json('data.order_number'));
        $this->assertSame(1, Order::query()->count());
        $this->assertSame('pending', $first->json('data.payment_status'));
        $this->assertSame('initiated', $first->json('data.payment_attempts.0.status'));

        $balance = InventoryBalance::query()->first();
        $this->assertSame(2, $balance->reserved);
        $this->assertSame(3, $balance->available());
    }

    public function test_checkout_rejects_unavailable_inventory(): void
    {
        ['variant' => $variant] = $this->seedSellableSku(1);

        $cart = $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variant->id,
            'quantity' => 3,
        ])->assertOk();
        $token = $cart->headers->get('X-Cart-Token');

        $this->withHeader('X-Cart-Token', $token)
            ->postJson('/api/v1/checkout/sessions', [
                'email' => 'guest@example.com',
                'shipping_method_code' => 'standard',
                'payment_method_code' => 'cod',
                'shipping_address' => [
                    'name' => 'Guest',
                    'phone' => '01700000002',
                    'line1' => '2 Test Street',
                    'district' => 'Dhaka',
                    'division' => 'Dhaka',
                ],
            ])->assertStatus(422)
            ->assertJsonPath('code', 'insufficient_stock');
    }

    public function test_simultaneous_checkout_does_not_oversell(): void
    {
        ['warehouse' => $warehouse, 'variant' => $variant] = $this->seedSellableSku(1);

        $address = [
            'name' => 'Buyer',
            'phone' => '01700000003',
            'line1' => '3 Test Street',
            'district' => 'Dhaka',
            'division' => 'Dhaka',
        ];

        /** @var \App\Services\Commerce\CartService $carts */
        $carts = app(\App\Services\Commerce\CartService::class);
        /** @var \App\Services\Commerce\CheckoutService $checkout */
        $checkout = app(\App\Services\Commerce\CheckoutService::class);

        $cartA = $carts->create();
        $cartA->warehouse_id = $warehouse->id;
        $cartA->save();
        $carts->addItem($cartA, $variant->id, 1);

        $cartB = $carts->create();
        $cartB->warehouse_id = $warehouse->id;
        $cartB->save();
        $carts->addItem($cartB, $variant->id, 1);

        $sessionA = $checkout->start($cartA->fresh('items'), [
            'email' => 'a@example.com',
            'shipping_method_code' => 'standard',
            'payment_method_code' => 'cod',
            'idempotency_key' => 'sim-a',
            'shipping_address' => $address,
        ]);
        $sessionB = $checkout->start($cartB->fresh('items'), [
            'email' => 'b@example.com',
            'shipping_method_code' => 'standard',
            'payment_method_code' => 'cod',
            'idempotency_key' => 'sim-b',
            'shipping_address' => $address,
        ]);

        $ok = 0;
        $fail = 0;
        foreach ([$sessionA, $sessionB] as $session) {
            try {
                $checkout->submit($session);
                $ok++;
            } catch (\App\Exceptions\DomainException $e) {
                $this->assertSame('insufficient_stock', $e->errorCode());
                $fail++;
            }
        }

        $this->assertSame(1, $ok);
        $this->assertSame(1, $fail);
        $this->assertSame(1, Order::query()->count());
        $this->assertSame(1, (int) InventoryBalance::query()->value('reserved'));
        $this->assertSame(0, (int) InventoryBalance::query()->first()->available());
    }

    public function test_cancellation_releases_reservation(): void
    {
        ['variant' => $variant] = $this->seedSellableSku(4);
        $user = User::factory()->create();
        $this->actingAs($user);

        $cart = $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variant->id,
            'quantity' => 1,
        ])->assertOk();
        $token = $cart->headers->get('X-Cart-Token');

        $session = $this->withHeader('X-Cart-Token', $token)
            ->postJson('/api/v1/checkout/sessions', [
                'shipping_method_code' => 'standard',
                'payment_method_code' => 'cod',
                'idempotency_key' => 'cancel-flow-1',
                'shipping_address' => [
                    'name' => $user->name,
                    'phone' => '01700000004',
                    'line1' => '4 Test Street',
                    'district' => 'Dhaka',
                    'division' => 'Dhaka',
                ],
            ])->assertCreated();

        $orderNumber = $this->postJson('/api/v1/checkout/sessions/'.$session->json('data.checkout_token').'/submit')
            ->assertCreated()
            ->json('data.order_number');

        $this->assertSame(1, InventoryBalance::query()->value('reserved'));

        $this->postJson("/api/v1/customer/orders/{$orderNumber}/cancel", ['reason' => 'changed_mind'])
            ->assertOk()
            ->assertJsonPath('data.status', 'cancelled');

        $this->assertSame(0, InventoryBalance::query()->value('reserved'));
    }

    public function test_admin_payment_status_not_inferred_from_frontend(): void
    {
        ['variant' => $variant] = $this->seedSellableSku(2);
        $admin = User::factory()->staff(StaffRole::Manager)->create();

        $cart = $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variant->id,
            'quantity' => 1,
        ])->assertOk();
        $token = $cart->headers->get('X-Cart-Token');
        $session = $this->withHeader('X-Cart-Token', $token)->postJson('/api/v1/checkout/sessions', [
            'email' => 'pay@example.com',
            'shipping_method_code' => 'standard',
            'payment_method_code' => 'sslcommerz',
            'idempotency_key' => 'pay-flow-1',
            'shipping_address' => [
                'name' => 'Payee',
                'phone' => '01700000005',
                'line1' => '5 Test Street',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
        ])->assertCreated();

        $orderNumber = $this->postJson('/api/v1/checkout/sessions/'.$session->json('data.checkout_token').'/submit')
            ->assertCreated()
            ->json('data.order_number');

        $order = Order::query()->where('order_number', $orderNumber)->first();
        $this->assertSame(PaymentStatus::Pending, $order->payment_status);

        $this->actingAs($admin);
        // PAY-FINAL: Admin cannot mark online orders paid without provider confirmation.
        $this->postJson("/api/v1/staff/orders/{$orderNumber}/payment-status", [
            'payment_status' => 'paid',
            'note' => 'Forged paid without gateway',
        ])->assertStatus(422)
            ->assertJsonPath('code', 'online_provider_confirmation_required');

        $this->assertSame(PaymentStatus::Pending, $order->fresh()->payment_status);

        $this->postJson("/api/v1/staff/orders/{$orderNumber}/payment-status", [
            'payment_status' => 'failed',
            'note' => 'Ops marked customer-reported failure',
        ])->assertOk()
            ->assertJsonPath('data.payment_status', 'failed');
    }

    public function test_staff_session_does_not_own_guest_cart_or_checkout(): void
    {
        ['variant' => $variant] = $this->seedSellableSku(4);
        $staff = User::factory()->staff(StaffRole::Admin)->create();
        $this->actingAs($staff);

        $cart = $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variant->id,
            'quantity' => 1,
        ])->assertOk();
        $token = $cart->headers->get('X-Cart-Token');

        $this->assertNull(\App\Models\Cart::query()->where('cart_token', $token)->value('user_id'));

        $session = $this->withHeader('X-Cart-Token', $token)
            ->postJson('/api/v1/checkout/sessions', [
                'phone' => '01711111111',
                'shipping_method_code' => 'standard',
                'payment_method_code' => 'cod',
                'shipping_address' => [
                    'name' => 'Guest After Staff',
                    'phone' => '01711111111',
                    'line1' => '2 Guest Lane',
                    'district' => 'Dhaka',
                    'division' => 'Dhaka',
                ],
            ])->assertCreated();

        $checkoutToken = $session->json('data.checkout_token');
        $this->flushHeaders();
        $this->getJson('/api/v1/checkout/sessions/'.$checkoutToken)->assertNotFound();

        $this->withHeader('X-Cart-Token', $token)
            ->getJson('/api/v1/checkout/sessions/'.$checkoutToken)
            ->assertOk();

        $orderNumber = $this->withHeader('X-Cart-Token', $token)
            ->postJson('/api/v1/checkout/sessions/'.$checkoutToken.'/submit')
            ->assertCreated()
            ->json('data.order_number');

        $order = Order::query()->where('order_number', $orderNumber)->firstOrFail();
        $this->assertNull($order->user_id);
        $this->assertSame(PaymentStatus::Pending, $order->payment_status);
        $this->assertSame('cod', $order->payment_method_code);
    }

    public function test_customer_order_is_hidden_from_other_customers_and_portals(): void
    {
        ['variant' => $variant] = $this->seedSellableSku(3);
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $staff = User::factory()->staff(StaffRole::Admin)->create();

        $this->actingAs($owner);
        $cart = $this->postJson('/api/v1/cart/items', [
            'product_variant_id' => $variant->id,
            'quantity' => 1,
        ])->assertOk();
        $token = $cart->headers->get('X-Cart-Token');
        $session = $this->withHeader('X-Cart-Token', $token)->postJson('/api/v1/checkout/sessions', [
            'shipping_method_code' => 'standard',
            'payment_method_code' => 'cod',
            'shipping_address' => [
                'name' => $owner->name,
                'phone' => '01722222222',
                'line1' => '3 Owner Road',
                'district' => 'Dhaka',
                'division' => 'Dhaka',
            ],
        ])->assertCreated();
        $orderNumber = $this->postJson('/api/v1/checkout/sessions/'.$session->json('data.checkout_token').'/submit')
            ->assertCreated()
            ->json('data.order_number');

        $this->assertSame($owner->id, Order::query()->where('order_number', $orderNumber)->value('user_id'));

        $this->actingAs($other);
        $this->getJson('/api/v1/customer/orders/'.$orderNumber)->assertNotFound();
        $this->postJson('/api/v1/orders/'.$orderNumber.'/payments/initiate', ['provider' => 'sandbox'])
            ->assertNotFound();
        $this->getJson('/api/v1/staff/cod/orders/'.$orderNumber)->assertForbidden();

        $this->actingAs($staff);
        $this->flushHeaders();
        $this->getJson('/api/v1/customer/orders/'.$orderNumber)->assertForbidden();
        $this->getJson('/api/v1/checkout/sessions/'.$session->json('data.checkout_token'))->assertNotFound();
    }
}
